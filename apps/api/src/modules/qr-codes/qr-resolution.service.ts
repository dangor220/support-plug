import type { db } from '../../db/index.js';

import { findPublicQrContext } from './qr-codes.repository.js';

export class QrResolutionError extends Error {
  constructor(
    public readonly code: 'QR_NOT_FOUND' | 'QR_UNAVAILABLE',
  ) {
    super(code);
    this.name = 'QrResolutionError';
  }
}

export async function resolvePublicQr(
  database: typeof db,
  publicId: string,
) {
  const context = await findPublicQrContext(database, publicId);

  if (!context) {
    throw new QrResolutionError('QR_NOT_FOUND');
  }

  if (
    context.qrStatus !== 'ACTIVE' ||
    context.assetLifecycleStatus !== 'ACTIVE' ||
    context.organizationStatus !== 'ACTIVE'
  ) {
    throw new QrResolutionError('QR_UNAVAILABLE');
  }

  return {
    organization: {
      name: context.organizationName,
    },
    asset: {
      name: context.assetName,
      category: context.assetCategory,
      location: context.location,
      operationalStatus:
        context.operationalStatus === 'UNKNOWN'
          ? null
          : context.operationalStatus,
    },
  };
}
