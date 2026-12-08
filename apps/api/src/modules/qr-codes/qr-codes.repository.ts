import { and, eq, isNull } from 'drizzle-orm';

import type { db } from '../../db/index.js';

import {
  assets,
  assetLocations,
  organizations,
  qrCodes,
} from '../../db/schema/index.js';

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export async function insertQrCode(
  tx: Transaction,
  input: {
    assetId: string;
    publicId: string;
  },
) {
  const [qrCode] = await tx
    .insert(qrCodes)
    .values({
      assetId: input.assetId,
      publicId: input.publicId,
    })
    .returning();

  if (!qrCode) {
    throw new Error('Failed to create QR code');
  }

  return qrCode;
}

export async function findPublicQrContext(
  database: typeof db,
  publicId: string,
) {
  const [result] = await database
    .select({
      qrStatus: qrCodes.status,
      assetName: assets.name,
      assetCategory: assets.category,
      assetLifecycleStatus: assets.lifecycleStatus,
      operationalStatus: assets.operationalStatus,
      organizationName: organizations.name,
      organizationStatus: organizations.status,
      location: assetLocations.location,
    })
    .from(qrCodes)
    .innerJoin(
      assets,
      eq(qrCodes.assetId, assets.id),
    )
    .innerJoin(
      organizations,
      eq(assets.organizationId, organizations.id),
    )
    .leftJoin(
      assetLocations,
      and(
        eq(assetLocations.assetId, assets.id),
        isNull(assetLocations.validUntil),
      ),
    )
    .where(eq(qrCodes.publicId, publicId))
    .limit(1);

  return result ?? null;
}
