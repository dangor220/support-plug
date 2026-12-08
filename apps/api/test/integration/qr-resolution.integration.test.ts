import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

import { eq } from "drizzle-orm";

import { buildApp } from "../../src/app.js";
import { db, closeDb } from "../../src/db/index.js";

import {
  assets,
  organizations,
  qrCodes,
} from '../../src/db/schema/index.js';

import { createAsset } from "../../src/modules/assets/assets.service.js";
import { createTestIdentity } from "./fixtures.js";

describe("QR Resolution integration", () => {
  let identity: Awaited<ReturnType<typeof createTestIdentity>>;
  let app: ReturnType<typeof buildApp>;
  let publicId: string;
  let assetId: string;

  beforeEach(async () => {
    identity = await createTestIdentity();

    app = buildApp({
      database: db,
    });

    await app.ready();

    const result = await createAsset({
      userId: identity.user.id,
      organizationId: identity.organization.id,
      name: "Test Air Conditioner",
      category: "HVAC",
      location: "Building A, Floor 2",
    });

    publicId = result.qrCode.publicId;
    assetId = result.asset.id;
  });

  afterEach(async () => {
    await app.close();
    await identity.cleanup();
  });

  afterAll(async () => {
    await closeDb();
  });

  it("should resolve an active QR code", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(200);

    expect(response.json()).toEqual({
      organization: {
        name: identity.organization.name,
      },
      asset: {
        name: "Test Air Conditioner",
        category: "HVAC",
        location: "Building A, Floor 2",
        operationalStatus: null,
      },
    });

    expect(response.body).not.toContain(assetId);
  });

  it("should return 404 for an unknown QR code", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/public/qr/unknown-public-id",
    });

    expect(response.statusCode).toBe(404);

    expect(response.json()).toEqual({
      error: "QR_NOT_FOUND",
    });
  });

  it("should reject a deactivated QR code", async () => {
    await db
      .update(qrCodes)
      .set({
        status: "INACTIVE",
        deactivatedAt: new Date(),
      })
      .where(eq(qrCodes.publicId, publicId));

    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(410);

    expect(response.json()).toEqual({
      error: "QR_UNAVAILABLE",
    });
  });

  it("should reject an inactive asset", async () => {
    await db
      .update(assets)
      .set({
        lifecycleStatus: "INACTIVE",
      })
      .where(eq(assets.id, assetId));

    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(410);

    expect(response.json()).toEqual({
      error: "QR_UNAVAILABLE",
    });
  });

  it("should expose operational status without blocking QR resolution", async () => {
    await db
      .update(assets)
      .set({
        operationalStatus: "OUT_OF_ORDER",
      })
      .where(eq(assets.id, assetId));

    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(200);

    expect(response.json().asset.operationalStatus).toBe("OUT_OF_ORDER");
  });

  it("should reject an archived asset", async () => {
    await db
      .update(assets)
      .set({
        lifecycleStatus: "ARCHIVED",
      })
      .where(eq(assets.id, assetId));

    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(410);
    expect(response.json()).toEqual({
      error: "QR_UNAVAILABLE",
    });
  });

  it("should reject a suspended organization", async () => {

    await db
      .update(organizations)
      .set({
        status: "SUSPENDED",
      })
      .where(eq(organizations.id, identity.organization.id));

    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(410);
    expect(response.json()).toEqual({
      error: "QR_UNAVAILABLE",
    });
  });

  it("should resolve a QR code when asset is under maintenance", async () => {
    await db
      .update(assets)
      .set({
        operationalStatus: "UNDER_MAINTENANCE",
      })
      .where(eq(assets.id, assetId));

    const response = await app.inject({
      method: "GET",
      url: `/public/qr/${publicId}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().asset.operationalStatus).toBe("UNDER_MAINTENANCE");
  });
});
