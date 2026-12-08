import { db } from '../../db/index.js';

import {
  hasActiveOwnerMembership,
} from './memberships.repository.js';

import {
  insertAsset,
  insertInitialLocation,
} from './assets.repository.js';

import { insertQrCode } from '../qr-codes/qr-codes.repository.js';
import { generatePublicId } from '../qr-codes/public-id.js';

type CreateAssetInput = {
  userId: string;
  organizationId: string;
  name: string;
  category: string;
  location: string;
  externalId?: string | null;
  description?: string | null;
  attributes?: Record<string, unknown>;
};

export type AssetOperations = {
  hasActiveOwnerMembership: (
    input: Parameters<typeof hasActiveOwnerMembership>[1],
  ) => ReturnType<typeof hasActiveOwnerMembership>;

  insertAsset: (
    input: Parameters<typeof insertAsset>[1],
  ) => ReturnType<typeof insertAsset>;

  insertInitialLocation: (
    input: Parameters<typeof insertInitialLocation>[1],
  ) => ReturnType<typeof insertInitialLocation>;

  insertQrCode: (
    input: Parameters<typeof insertQrCode>[1],
  ) => ReturnType<typeof insertQrCode>;
};

export type CreateAssetDependencies = {
  transaction: <T>(
    callback: (operations: AssetOperations) => Promise<T>,
  ) => Promise<T>;
  generatePublicId: typeof generatePublicId;
};

export class AssetAccessError extends Error {
  constructor() {
    super('Active organization owner membership required');
    this.name = 'AssetAccessError';
  }
}

const defaultDependencies: CreateAssetDependencies = {
  transaction: (callback) =>
    db.transaction((tx) =>
      callback({
        hasActiveOwnerMembership: (input) =>
          hasActiveOwnerMembership(tx, input),

        insertAsset: (input) =>
          insertAsset(tx, input),

        insertInitialLocation: (input) =>
          insertInitialLocation(tx, input),

        insertQrCode: (input) =>
          insertQrCode(tx, input),
      }),
    ),

  generatePublicId,
};


export async function createAsset(
  input: CreateAssetInput,
  overrides: Partial<CreateAssetDependencies> = {},
) {
  const transaction =
    overrides.transaction ?? defaultDependencies.transaction;

  const generatePublicId =
    overrides.generatePublicId ?? defaultDependencies.generatePublicId;

  return transaction(async (operations) => {
    const hasAccess = await operations.hasActiveOwnerMembership({
      userId: input.userId,
      organizationId: input.organizationId,
    });

    if (!hasAccess) {
      throw new AssetAccessError();
    }

    const asset = await operations.insertAsset({
      organizationId: input.organizationId,
      name: input.name,
      category: input.category,
      externalId: input.externalId,
      description: input.description,
      attributes: input.attributes,
    });

    const location = await operations.insertInitialLocation({
      assetId: asset.id,
      location: input.location,
    });

    const qrCode = await operations.insertQrCode({
      assetId: asset.id,
      publicId: generatePublicId(),
    });

    return {
      asset,
      location,
      qrCode,
    };
  });
}
