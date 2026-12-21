import { describe, expect, it, vi } from 'vitest';

import {
  requestGuestAccess,
  type RequestGuestAccessDependencies,
} from '../../../src/modules/guest-identity/guest-identity.service.js';

import { hashAuthToken } from '../../../src/modules/guest-identity/guest-identity.utils.js';

describe('requestGuestAccess', () => {
  function createDependencies() {
    const submission = {
      id: 'pending-submission-id',
      publicId: 'public-qr-id',
      reporterName: 'John Doe',
      reporterEmail: 'john.doe@example.com',
      reporterPhone: '+358401234567',
      description: 'Air conditioner is not cooling',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      createdAt: new Date(),
    };
    const resolvePublicQr = vi.fn(async () => ({
      organization: {
        name: 'Test Organization',
      },
      asset: {
        name: 'Air Conditioner',
        category: 'EQUIPMENT',
        location: null,
        operationalStatus: null,
      },
    }));

    const authToken = {
      id: 'auth-token-id',
      email: 'john.doe@example.com',
      tokenHash: 'a'.repeat(64),
      purpose: 'SUBMISSION_CONFIRMATION' as const,
      pendingSubmissionId: submission.id,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      consumedAt: null,
      createdAt: new Date(),
    };

    const insertPendingSubmission = vi.fn(async () => submission);
    const insertGuestAuthToken = vi.fn(async () => authToken);

    const transaction: RequestGuestAccessDependencies['transaction'] = async (
      callback,
    ) =>
      callback({
        insertPendingSubmission,
        insertGuestAuthToken,
      });

    return {
      dependencies: { transaction, resolvePublicQr },
      insertPendingSubmission,
      insertGuestAuthToken,
      resolvePublicQr,
    };
  }
  it('should reject unavailable QR before starting a transaction', async () => {
    const transaction = vi.fn();
    const resolvePublicQr = vi.fn(async () => {
      throw new Error('QR_UNAVAILABLE');
    });

    await expect(
      requestGuestAccess(
        {
          publicId: 'public-qr-id',
          reporterName: 'John Doe',
          reporterEmail: 'john@example.com',
          description: 'Test request',
        },
        { transaction, resolvePublicQr },
      ),
    ).rejects.toThrow('QR_UNAVAILABLE');

    expect(resolvePublicQr).toHaveBeenCalledOnce();
    expect(transaction).not.toHaveBeenCalled();
  });

  it('should reject unknown QR before starting a transaction', async () => {
    const transaction = vi.fn();
    const resolvePublicQr = vi.fn(async () => {
      throw new Error('QR_NOT_FOUND');
    });

    await expect(
      requestGuestAccess(
        {
          publicId: 'unknown-qr',
          reporterName: 'John Doe',
          reporterEmail: 'john@example.com',
          description: 'Test request',
        },
        { transaction, resolvePublicQr },
      ),
    ).rejects.toThrow('QR_NOT_FOUND');

    expect(resolvePublicQr).toHaveBeenCalledOnce();
    expect(transaction).not.toHaveBeenCalled();
  });

  it('should normalize email and create a pending submission with a confirmation token', async () => {
    const {
      dependencies,
      insertPendingSubmission,
      insertGuestAuthToken,
      resolvePublicQr,
    } = createDependencies();

    const result = await requestGuestAccess(
      {
        publicId: 'public-qr-id',
        reporterName: 'John Doe',
        reporterEmail: '  John.Doe@Example.COM  ',
        reporterPhone: '+358401234567',
        description: 'Air conditioner is not cooling',
      },
      dependencies,
    );

    expect(resolvePublicQr).toHaveBeenCalledWith('public-qr-id');
    expect(resolvePublicQr).toHaveBeenCalledOnce();
    expect(result.pendingSubmissionId).toBe('pending-submission-id');
    expect(result.email).toBe('john.doe@example.com');
    expect(result.rawToken).toMatch(/^[A-Za-z0-9_-]+$/);

    expect(insertPendingSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        publicId: 'public-qr-id',
        reporterName: 'John Doe',
        reporterEmail: 'john.doe@example.com',
        reporterPhone: '+358401234567',
        description: 'Air conditioner is not cooling',
        expiresAt: expect.any(Date),
      }),
    );

    expect(insertGuestAuthToken).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'john.doe@example.com',
        tokenHash: hashAuthToken(result.rawToken),
        purpose: 'SUBMISSION_CONFIRMATION',
        pendingSubmissionId: 'pending-submission-id',
        expiresAt: expect.any(Date),
      }),
    );
  });

  it('should reject invalid email addresses before starting a transaction', async () => {
    const transaction = vi.fn();

    await expect(
      requestGuestAccess(
        {
          publicId: 'public-qr-id',
          reporterName: 'John Doe',
          reporterEmail: 'invalid-email',
          description: 'Test request',
        },
        { transaction },
      ),
    ).rejects.toThrow();

    expect(transaction).not.toHaveBeenCalled();
  });

  it('should propagate token creation errors so the transaction can roll back', async () => {
    const insertPendingSubmission = vi.fn(async () => ({
      id: 'pending-submission-id',
      publicId: 'public-qr-id',
      reporterName: 'John Doe',
      reporterEmail: 'john@example.com',
      reporterPhone: null,
      description: 'Test request',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      createdAt: new Date(),
    }));

    const insertGuestAuthToken = vi.fn(async () => {
      throw new Error('Token storage failed');
    });

    const transaction: RequestGuestAccessDependencies['transaction'] = async (
      callback,
    ) =>
      callback({
        insertPendingSubmission,
        insertGuestAuthToken,
      });

    await expect(
      requestGuestAccess(
        {
          publicId: 'public-qr-id',
          reporterName: 'John Doe',
          reporterEmail: 'john@example.com',
          description: 'Test request',
        },
        {
          transaction,
          resolvePublicQr: vi.fn(async () => ({
            organization: { name: 'Test Organization' },
            asset: {
              name: 'Air Conditioner',
              category: 'EQUIPMENT',
              location: null,
              operationalStatus: null,
            },
          })),
        },
      ),
    ).rejects.toThrow('Token storage failed');

    expect(insertPendingSubmission).toHaveBeenCalledOnce();
    expect(insertGuestAuthToken).toHaveBeenCalledOnce();
  });
});
