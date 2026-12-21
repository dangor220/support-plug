import { db } from '../../db/index.js';
import { env } from '../../config/env.js';

import { resolvePublicQr } from '../qr-codes/qr-resolution.service.js';

import {
  generateAuthToken,
  hashAuthToken,
  normalizeEmail,
} from './guest-identity.utils.js';

import {
  insertGuestAuthToken,
  insertPendingSubmission,
} from './guest-identity.repository.js';

type GuestIdentityOperations = {
  insertPendingSubmission: (
    input: Parameters<typeof insertPendingSubmission>[1],
  ) => ReturnType<typeof insertPendingSubmission>;

  insertGuestAuthToken: (
    input: Parameters<typeof insertGuestAuthToken>[1],
  ) => ReturnType<typeof insertGuestAuthToken>;
};

export type RequestGuestAccessDependencies = {
  resolvePublicQr: (
    publicId: string,
  ) => ReturnType<typeof resolvePublicQr>;

  transaction: <T>(
    callback: (operations: GuestIdentityOperations) => Promise<T>,
  ) => Promise<T>;
};

type RequestGuestAccessInput = {
  publicId: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone?: string | null;
  description: string;
};

const defaultDependencies: RequestGuestAccessDependencies = {
  resolvePublicQr: (publicId) => resolvePublicQr(db, publicId),

  transaction: (callback) =>
    db.transaction((tx) =>
      callback({
        insertPendingSubmission: (input) =>
          insertPendingSubmission(tx, input),

        insertGuestAuthToken: (input) =>
          insertGuestAuthToken(tx, input),
      }),
    ),
};

export async function requestGuestAccess(
  input: RequestGuestAccessInput,
  overrides: Partial<RequestGuestAccessDependencies> = {},
) {
  const resolveQr =
    overrides.resolvePublicQr ?? defaultDependencies.resolvePublicQr;

  const transaction =
    overrides.transaction ?? defaultDependencies.transaction;

  const email = normalizeEmail(input.reporterEmail);

  await resolveQr(input.publicId);

  const rawToken = generateAuthToken();
  const tokenHash = hashAuthToken(rawToken);

  const now = new Date();

  const tokenExpiresAt = new Date(
    now.getTime() + env.GUEST_MAGIC_LINK_TTL_SECONDS * 1000,
  );

  const submissionExpiresAt = new Date(
    now.getTime() + env.GUEST_PENDING_SUBMISSION_TTL_SECONDS * 1000,
  );

  const result = await transaction(async (operations) => {
    const submission = await operations.insertPendingSubmission({
      publicId: input.publicId,
      reporterName: input.reporterName,
      reporterEmail: email,
      reporterPhone: input.reporterPhone,
      description: input.description,
      expiresAt: submissionExpiresAt,
    });

    await operations.insertGuestAuthToken({
      email,
      tokenHash,
      purpose: 'SUBMISSION_CONFIRMATION',
      pendingSubmissionId: submission.id,
      expiresAt: tokenExpiresAt,
    });

    return {
      pendingSubmissionId: submission.id,
      email,
      tokenExpiresAt,
    };
  });

  return {
    ...result,
    rawToken,
  };
}
