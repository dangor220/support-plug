import type { db } from '../../db/index.js';

import { assets, assetLocations } from '../../db/schema/index.js';

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type CreateAssetInput = {
  organizationId: string;
  name: string;
  category: string;
  externalId?: string | null;
  description?: string | null;
  attributes?: Record<string, unknown>;
};

export async function insertAsset(
  tx: Transaction,
  input: CreateAssetInput,
) {
  const [asset] = await tx
    .insert(assets)
    .values({
      organizationId: input.organizationId,
      name: input.name,
      category: input.category,
      externalId: input.externalId ?? null,
      description: input.description ?? null,
      attributes: input.attributes ?? {},
    })
    .returning();

  if (!asset) {
    throw new Error('Failed to create asset');
  }

  return asset;
}

export async function insertInitialLocation(
  tx: Transaction,
  input: {
    assetId: string;
    location: string;
  },
) {
  const [location] = await tx
    .insert(assetLocations)
    .values({
      assetId: input.assetId,
      location: input.location,
    })
    .returning();

  if (!location) {
    throw new Error('Failed to create initial asset location');
  }

  return location;
}
