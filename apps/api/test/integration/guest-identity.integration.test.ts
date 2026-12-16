import {
  afterAll,
  afterEach,
  describe,
  expect,
  it,
} from 'vitest';

import { eq } from 'drizzle-orm';

import { db, closeDb } from '../../src/db/index.js';

import {
  guestAuthTokens,
  pendingTicketSubmissions,
} from '../../src/db/schema/index.js';

import {
  consumeGuestAuthToken,
  insertGuestAuthToken,
  insertPendingSubmission,
} from '../../src/modules/guest-identity/guest-identity.repository.js';

import {
  hashAuthToken,
} from '../../src/modules/guest-identity/guest-identity.utils.js';

describe('Guest identity repository integration', () => {
  let pendingSubmissionId: string | null = null;
  let tokenHash: string | null = null;

  afterEach(async () => {
    if (tokenHash) {
      await db
        .delete(guestAuthTokens)
        .where(eq(guestAuthTokens.tokenHash, tokenHash));

      tokenHash = null;
    }

    if (pendingSubmissionId) {
      await db
        .delete(pendingTicketSubmissions)
        .where(eq(pendingTicketSubmissions.id, pendingSubmissionId));

      pendingSubmissionId = null;
    }
  });

  afterAll(async () => {
    await closeDb();
  });

  it('should create a pending submission and its confirmation token', async () => {
    const email = `guest-${crypto.randomUUID()}@example.com`;
    const rawToken = crypto.randomUUID();
    tokenHash = hashAuthToken(rawToken);

    const result = await db.transaction(async (tx) => {
      const submission = await insertPendingSubmission(tx, {
        publicId: 'test-public-id',
        reporterName: 'John Doe',
        reporterEmail: email,
        reporterPhone: '+358401234567',
        description: 'Air conditioner is not cooling',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });

      pendingSubmissionId = submission.id;

      const authToken = await insertGuestAuthToken(tx, {
        email,
        tokenHash: tokenHash!,
        purpose: 'SUBMISSION_CONFIRMATION',
        pendingSubmissionId: submission.id,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });

      return { submission, authToken };
    });

    expect(result.submission.reporterEmail).toBe(email);
    expect(result.submission.description).toBe(
      'Air conditioner is not cooling',
    );
    expect(result.authToken.tokenHash).toBe(tokenHash);
    expect(result.authToken.consumedAt).toBeNull();
    expect(result.authToken.pendingSubmissionId).toBe(
      result.submission.id,
    );
  });

  it('should allow a token to be consumed only once', async () => {
    const email = `guest-${crypto.randomUUID()}@example.com`;
    const rawToken = crypto.randomUUID();
    tokenHash = hashAuthToken(rawToken);

    await db.transaction(async (tx) => {
      await insertGuestAuthToken(tx, {
        email,
        tokenHash: tokenHash!,
        purpose: 'GUEST_SIGN_IN',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });
    });

    const firstConsumption = await db.transaction(async (tx) =>
      consumeGuestAuthToken(tx, tokenHash!),
    );

    const secondConsumption = await db.transaction(async (tx) =>
      consumeGuestAuthToken(tx, tokenHash!),
    );

    expect(firstConsumption).not.toBeNull();
    expect(firstConsumption?.consumedAt).toBeInstanceOf(Date);
    expect(secondConsumption).toBeNull();
  });

  it('should reject an expired token without consuming it', async () => {
    const email = `guest-${crypto.randomUUID()}@example.com`;
    const rawToken = crypto.randomUUID();
    tokenHash = hashAuthToken(rawToken);

    await db.transaction(async (tx) => {
      await insertGuestAuthToken(tx, {
        email,
        tokenHash: tokenHash!,
        purpose: 'GUEST_SIGN_IN',
        expiresAt: new Date(Date.now() - 60 * 1000),
      });
    });

    const consumption = await db.transaction(async (tx) =>
      consumeGuestAuthToken(tx, tokenHash!),
    );

    const [storedToken] = await db
      .select()
      .from(guestAuthTokens)
      .where(eq(guestAuthTokens.tokenHash, tokenHash))
      .limit(1);

    expect(consumption).toBeNull();
    expect(storedToken?.consumedAt).toBeNull();
  });
});
