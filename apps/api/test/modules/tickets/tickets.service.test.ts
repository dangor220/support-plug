import { describe, expect, it, vi } from 'vitest';

import {
  createTicket,
  createTicketInTransaction,
  TicketCreationError,
} from '../../../src/modules/tickets/tickets.service.js';

import type {
  CreateTicketDependencies,
} from '../../../src/modules/tickets/tickets.service.js';

import type {
  findTicketCreationContext,
} from '../../../src/modules/tickets/tickets.repository.js';

const input = {
  publicId: 'test-public-id',
  reporterName: 'John Doe',
  reporterEmail: 'john@example.com',
  reporterPhone: '+358401234567',
  description: 'Air conditioner is not cooling',
};

type TicketContext = NonNullable<
  Awaited<ReturnType<typeof findTicketCreationContext>>
>;

const activeContext: TicketContext = {
  qrStatus: 'ACTIVE' as const,
  assetId: 'asset-1',
  organizationId: 'organization-1',
  assetLifecycleStatus: 'ACTIVE' as const,
  organizationStatus: 'ACTIVE' as const,
  location: 'Building A, Floor 2',
};

function createOperations(
  context: TicketContext | null = activeContext,
) {
  return {
    findTicketCreationContext: vi.fn().mockResolvedValue(context),

    insertTicket: vi.fn().mockResolvedValue({
      id: 'ticket-1',
      organizationId: 'organization-1',
      assetId: 'asset-1',
      status: 'NEW',
      locationSnapshot: 'Building A, Floor 2',
    }),
  };
}

function createDependencies(
  context: TicketContext | null = activeContext,
) {
  const operations = createOperations(context);

  const dependencies: CreateTicketDependencies = {
    transaction: (callback) => callback(operations),
  };

  return {
    dependencies,
    operations,
  };
}

describe('createTicketInTransaction', () => {
  it('should create a ticket using the provided transaction operations', async () => {
    const operations = createOperations();

    const result = await createTicketInTransaction(
      input,
      operations,
    );

    expect(result.id).toBe('ticket-1');

    expect(operations.findTicketCreationContext)
      .toHaveBeenCalledWith(input.publicId);

    expect(operations.insertTicket).toHaveBeenCalledWith({
      organizationId: 'organization-1',
      assetId: 'asset-1',
      reporterName: input.reporterName,
      reporterEmail: input.reporterEmail,
      reporterPhone: input.reporterPhone,
      description: input.description,
      locationSnapshot: 'Building A, Floor 2',
    });
  });

  it('should reject an unknown QR code', async () => {
    const operations = createOperations(null);

    await expect(
      createTicketInTransaction(input, operations),
    ).rejects.toMatchObject({
      code: 'QR_NOT_FOUND',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'inactive QR code',
      context: { ...activeContext, qrStatus: 'INACTIVE' as const },
    },
    {
      name: 'inactive asset',
      context: {
        ...activeContext,
        assetLifecycleStatus: 'INACTIVE' as const,
      },
    },
    {
      name: 'archived asset',
      context: {
        ...activeContext,
        assetLifecycleStatus: 'ARCHIVED' as const,
      },
    },
    {
      name: 'suspended organization',
      context: {
        ...activeContext,
        organizationStatus: 'SUSPENDED' as const,
      },
    },
  ])('should reject an unavailable resource: $name', async ({ context }) => {
    const operations = createOperations(context);

    await expect(
      createTicketInTransaction(input, operations),
    ).rejects.toMatchObject({
      code: 'QR_UNAVAILABLE',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it('should preserve a null location snapshot', async () => {
    const operations = createOperations({
      ...activeContext,
      location: null,
    });

    await createTicketInTransaction(input, operations);

    expect(operations.insertTicket).toHaveBeenCalledWith(
      expect.objectContaining({
        locationSnapshot: null,
      }),
    );
  });
});

describe('createTicket', () => {
  it('should create a ticket using the QR context', async () => {
    const { dependencies, operations } = createDependencies();

    const result = await createTicket(input, dependencies);

    expect(result.id).toBe('ticket-1');

    expect(operations.findTicketCreationContext)
      .toHaveBeenCalledWith(input.publicId);

    expect(operations.insertTicket).toHaveBeenCalledWith({
      organizationId: 'organization-1',
      assetId: 'asset-1',
      reporterName: input.reporterName,
      reporterEmail: input.reporterEmail,
      reporterPhone: input.reporterPhone,
      description: input.description,
      locationSnapshot: 'Building A, Floor 2',
    });
  });

  it('should reject an unknown QR code', async () => {
    const { dependencies, operations } = createDependencies(null);

    await expect(
      createTicket(input, dependencies),
    ).rejects.toThrow(TicketCreationError);

    await expect(
      createTicket(input, dependencies),
    ).rejects.toMatchObject({
      code: 'QR_NOT_FOUND',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it('should reject an inactive QR code', async () => {
    const { dependencies, operations } = createDependencies({
      ...activeContext,
      qrStatus: 'INACTIVE',
    });

    await expect(
      createTicket(input, dependencies),
    ).rejects.toMatchObject({
      code: 'QR_UNAVAILABLE',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it('should reject an inactive asset', async () => {
    const { dependencies, operations } = createDependencies({
      ...activeContext,
      assetLifecycleStatus: 'INACTIVE',
    });

    await expect(
      createTicket(input, dependencies),
    ).rejects.toMatchObject({
      code: 'QR_UNAVAILABLE',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it('should reject an archived asset', async () => {
    const { dependencies, operations } = createDependencies({
      ...activeContext,
      assetLifecycleStatus: 'ARCHIVED',
    });

    await expect(
      createTicket(input, dependencies),
    ).rejects.toMatchObject({
      code: 'QR_UNAVAILABLE',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it('should reject a suspended organization', async () => {
    const { dependencies, operations } = createDependencies({
      ...activeContext,
      organizationStatus: 'SUSPENDED',
    });

    await expect(
      createTicket(input, dependencies),
    ).rejects.toMatchObject({
      code: 'QR_UNAVAILABLE',
    });

    expect(operations.insertTicket).not.toHaveBeenCalled();
  });

  it('should preserve a null location snapshot', async () => {
    const { dependencies, operations } = createDependencies({
      ...activeContext,
      location: null,
    });

    await createTicket(input, dependencies);

    expect(operations.insertTicket).toHaveBeenCalledWith(
      expect.objectContaining({
        locationSnapshot: null,
      }),
    );
  });
});
