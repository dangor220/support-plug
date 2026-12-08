import type { db } from '../../db/index.js';

import { qrCodes } from '../../db/schema/index.js';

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
