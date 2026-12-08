import { describe, expect, it, vi } from 'vitest';

import {
  AssetAccessError,
  createAsset,
} from '../../../src/modules/assets/assets.service.js';

import type {
  AssetOperations,
  CreateAssetDependencies,
} from '../../../src/modules/assets/assets.service.js';

const input = {
  userId: 'user-1',
  organizationId: 'organization-1',
  name: 'Air Conditioner',
  category: 'HVAC',
  location: 'Building A, Floor 2',
};

function createDependencies(hasAccess = true) {
  const operations: AssetOperations = {
    hasActiveOwnerMembership: vi.fn().mockResolvedValue(hasAccess),

    insertAsset: vi.fn().mockResolvedValue({
      id: 'asset-1',
    }),

    insertInitialLocation: vi.fn().mockResolvedValue({
      id: 'location-1',
      assetId: 'asset-1',
      location: input.location,
    }),

    insertQrCode: vi.fn().mockResolvedValue({
      id: 'qr-1',
      assetId: 'asset-1',
      publicId: 'test-public-id',
    }),
  };

  const dependencies: CreateAssetDependencies = {
    transaction: (callback) => callback(operations),
    generatePublicId: vi.fn().mockReturnValue('test-public-id'),
  };

  return {
    dependencies,
    operations,
  };
}

describe('createAsset', () => {
  it('should create an asset, initial location and QR code', async () => {
    const { dependencies, operations } = createDependencies();

    const result = await createAsset(input, dependencies);

    expect(result.asset.id).toBe('asset-1');
    expect(result.location.id).toBe('location-1');
    expect(result.qrCode.id).toBe('qr-1');

    expect(operations.hasActiveOwnerMembership).toHaveBeenCalledOnce();
    expect(operations.insertAsset).toHaveBeenCalledOnce();
    expect(operations.insertInitialLocation).toHaveBeenCalledOnce();
    expect(operations.insertQrCode).toHaveBeenCalledOnce();

    expect(dependencies.generatePublicId).toHaveBeenCalledOnce();
  });

  it('should reject when the user has no active owner membership', async () => {
    const { dependencies } = createDependencies(false);

    await expect(
      createAsset(input, dependencies),
    ).rejects.toThrow(AssetAccessError);
  });

  it('should not create records when access is denied', async () => {
    const { dependencies, operations } = createDependencies(false);

    await expect(
      createAsset(input, dependencies),
    ).rejects.toThrow(AssetAccessError);

    expect(operations.insertAsset).not.toHaveBeenCalled();
    expect(operations.insertInitialLocation).not.toHaveBeenCalled();
    expect(operations.insertQrCode).not.toHaveBeenCalled();
  });

  it('should propagate QR code creation errors', async () => {
    const { dependencies, operations } = createDependencies();

    vi.mocked(operations.insertQrCode).mockRejectedValue(
      new Error('QR code creation failed'),
    );

    await expect(
      createAsset(input, dependencies),
    ).rejects.toThrow('QR code creation failed');

    expect(operations.insertAsset).toHaveBeenCalledOnce();
    expect(operations.insertInitialLocation).toHaveBeenCalledOnce();
    expect(operations.insertQrCode).toHaveBeenCalledOnce();
  });
});
