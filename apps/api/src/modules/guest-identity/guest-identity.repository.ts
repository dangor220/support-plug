import { and, eq, gt, isNull } from 'drizzle-orm';

import type { db } from '../../db/index.js';

import {
  guestAuthTokens,
  guestAuthTokenPurposeEnum,
  pendingTicketSubmissions,
} from '../../db/schema/index.js';

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type InsertPendingSubmissionInput = {
  publicId: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone?: string | null;
  description: string;
  expiresAt: Date;
};

export async function insertPendingSubmission(
  tx: Transaction,
  input: InsertPendingSubmissionInput,
) {
  const [submission] = await tx
    .insert(pendingTicketSubmissions)
    .values({
      publicId: input.publicId,
      reporterName: input.reporterName,
      reporterEmail: input.reporterEmail,
      reporterPhone: input.reporterPhone ?? null,
      description: input.description,
      expiresAt: input.expiresAt,
    })
    .returning();

  if (!submission) {
    throw new Error('Failed to create pending ticket submission');
  }

  return submission;
}

type GuestAuthTokenPurpose =
  (typeof guestAuthTokenPurposeEnum.enumValues)[number];

type InsertGuestAuthTokenInput = {
  email: string;
  tokenHash: string;
  purpose: GuestAuthTokenPurpose;
  pendingSubmissionId?: string | null;
  expiresAt: Date;
};

export async function insertGuestAuthToken(
  tx: Transaction,
  input: InsertGuestAuthTokenInput,
) {
  const [token] = await tx
    .insert(guestAuthTokens)
    .values({
      email: input.email,
      tokenHash: input.tokenHash,
      purpose: input.purpose,
      pendingSubmissionId: input.pendingSubmissionId ?? null,
      expiresAt: input.expiresAt,
    })
    .returning();

  if (!token) {
    throw new Error('Failed to create guest auth token');
  }

  return token;
}

/**
 * Atomically consumes a token only if it has not been consumed
 * and its expiration time is still in the future.
 */
export async function consumeGuestAuthToken(
  tx: Transaction,
  tokenHash: string,
  now: Date = new Date(),
) {
  const [token] = await tx
    .update(guestAuthTokens)
    .set({
      consumedAt: now,
    })
    .where(
      and(
        eq(guestAuthTokens.tokenHash, tokenHash),
        isNull(guestAuthTokens.consumedAt),
        gt(guestAuthTokens.expiresAt, now),
      ),
    )
    .returning();

  return token ?? null;
}
