import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

import { eq, inArray } from "drizzle-orm";

import { db, closeDb } from "../../src/db/index.js";

import { assets, assetLocations, qrCodes } from "../../src/db/schema/index.js";

import {
  createAsset,
  AssetAccessError,
} from "../../src/modules/assets/assets.service.js";

import { randomUUID } from "node:crypto";

import { createTestIdentity } from "./fixtures.js";

describe("Asset Management integration", () => {
  let identity: Awaited<ReturnType<typeof createTestIdentity>>;

  beforeEach(async () => {
    identity = await createTestIdentity();
  });

  afterEach(async () => {
    await identity?.cleanup();
  });

  afterAll(async () => {
    await closeDb();
  });

  it("should create an asset with initial location and QR code", async () => {
    const result = await createAsset({
      userId: identity.user.id,
      organizationId: identity.organization.id,
      name: "Integration Test Air Conditioner",
      category: "HVAC",
      location: "Building A, Floor 2",
      externalId: "TEST-ASSET-001",
      description: "Integration test asset",
      attributes: {
        manufacturer: "Test Manufacturer",
        model: "Test Model",
      },
    });

    expect(result.asset.organizationId).toBe(identity.organization.id);
    expect(result.asset.name).toBe("Integration Test Air Conditioner");
    expect(result.asset.externalId).toBe("TEST-ASSET-001");

    expect(result.location.assetId).toBe(result.asset.id);
    expect(result.location.location).toBe("Building A, Floor 2");

    expect(result.qrCode.assetId).toBe(result.asset.id);
    expect(result.qrCode.publicId).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const [storedAsset] = await db
      .select()
      .from(assets)
      .where(eq(assets.id, result.asset.id));

    const [storedLocation] = await db
      .select()
      .from(assetLocations)
      .where(eq(assetLocations.id, result.location.id));

    const [storedQrCode] = await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.id, result.qrCode.id));

    expect(storedAsset).toBeDefined();
    expect(storedLocation).toBeDefined();
    expect(storedQrCode).toBeDefined();
  });

  it("should reject asset creation for an AGENT", async () => {
    await identity.cleanup();

    identity = await createTestIdentity({
      role: "AGENT",
      status: "ACTIVE",
    });

    await expect(
      createAsset({
        userId: identity.user.id,
        organizationId: identity.organization.id,
        name: "Forbidden Asset",
        category: "HVAC",
        location: "Building A",
      }),
    ).rejects.toBeInstanceOf(AssetAccessError);

    const storedAssets = await db
      .select()
      .from(assets)
      .where(eq(assets.organizationId, identity.organization.id));

    expect(storedAssets).toHaveLength(0);
  });

  it("should reject asset creation for an INVITED OWNER", async () => {
    await identity.cleanup();

    identity = await createTestIdentity({
      role: "OWNER",
      status: "INVITED",
    });

    await expect(
      createAsset({
        userId: identity.user.id,
        organizationId: identity.organization.id,
        name: "Forbidden Asset",
        category: "HVAC",
        location: "Building A",
      }),
    ).rejects.toBeInstanceOf(AssetAccessError);

    const storedAssets = await db
      .select()
      .from(assets)
      .where(eq(assets.organizationId, identity.organization.id));

    expect(storedAssets).toHaveLength(0);
  });

  it("should rollback asset and location when QR code creation fails", async () => {
    const existingPublicId = randomUUID();

    const [seedAsset] = await db
      .insert(assets)
      .values({
        organizationId: identity.organization.id,
        name: "Existing Asset",
        category: "HVAC",
      })
      .returning();

    if (!seedAsset) {
      throw new Error("Failed to create seed asset");
    }

    await db.insert(qrCodes).values({
      assetId: seedAsset.id,
      publicId: existingPublicId,
    });

    await expect(
      createAsset(
        {
          userId: identity.user.id,
          organizationId: identity.organization.id,
          name: "Asset That Must Be Rolled Back",
          category: "HVAC",
          location: "Building B",
        },
        {
          generatePublicId: () => existingPublicId,
        },
      ),
    ).rejects.toThrow();

    const createdAssets = await db
      .select()
      .from(assets)
      .where(eq(assets.organizationId, identity.organization.id));

    const organizationAssetIds = db
      .select({ id: assets.id })
      .from(assets)
      .where(eq(assets.organizationId, identity.organization.id));

    const createdLocations = await db
      .select()
      .from(assetLocations)
      .where(inArray(assetLocations.assetId, organizationAssetIds));

    const createdQrCodes = await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.publicId, existingPublicId));

    expect(createdAssets).toHaveLength(1);
    expect(createdAssets[0]?.id).toBe(seedAsset.id);

    expect(createdLocations).toHaveLength(0);

    expect(createdQrCodes).toHaveLength(1);
    expect(createdQrCodes[0]?.assetId).toBe(seedAsset.id);
  });
});
