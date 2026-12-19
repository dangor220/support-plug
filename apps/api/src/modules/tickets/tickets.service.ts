import { db } from '../../db/index.js';

import {
  findTicketCreationContext,
  insertTicket,
} from './tickets.repository.js';

export type TicketCreationOperations = {
  findTicketCreationContext: (
    publicId: string,
  ) => ReturnType<typeof findTicketCreationContext>;

  insertTicket: (
    input: Parameters<typeof insertTicket>[1],
  ) => ReturnType<typeof insertTicket>;
};

export type CreateTicketDependencies = {
  transaction: <T>(
    callback: (operations: TicketCreationOperations) => Promise<T>,
  ) => Promise<T>;
};

type CreateTicketInput = {
  publicId: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone?: string | null;
  description: string;
};

export class TicketCreationError extends Error {
  constructor(
    public readonly code: 'QR_NOT_FOUND' | 'QR_UNAVAILABLE',
  ) {
    super(code);
    this.name = 'TicketCreationError';
  }
}

/**
 * Creates a ticket using operations bound to an existing transaction.
 * Does not start or commit a transaction itself.
 */
export async function createTicketInTransaction(
  input: CreateTicketInput,
  operations: TicketCreationOperations,
) {
  const context = await operations.findTicketCreationContext(
    input.publicId,
  );

  if (!context) {
    throw new TicketCreationError('QR_NOT_FOUND');
  }

  if (
    context.qrStatus !== 'ACTIVE' ||
    context.assetLifecycleStatus !== 'ACTIVE' ||
    context.organizationStatus !== 'ACTIVE'
  ) {
    throw new TicketCreationError('QR_UNAVAILABLE');
  }

  return operations.insertTicket({
    organizationId: context.organizationId,
    assetId: context.assetId,
    reporterName: input.reporterName,
    reporterEmail: input.reporterEmail,
    reporterPhone: input.reporterPhone,
    description: input.description,
    locationSnapshot: context.location,
  });
}

const defaultDependencies: CreateTicketDependencies = {
  transaction: (callback) =>
    db.transaction((tx) =>
      callback({
        findTicketCreationContext: (publicId) =>
          findTicketCreationContext(tx, publicId),

        insertTicket: (input) =>
          insertTicket(tx, input),
      }),
    ),
};

/**
 * Creates a ticket in its own transaction.
 */
export async function createTicket(
  input: CreateTicketInput,
  overrides: Partial<CreateTicketDependencies> = {},
) {
  const transaction =
    overrides.transaction ?? defaultDependencies.transaction;

  return transaction((operations) =>
    createTicketInTransaction(input, operations),
  );
}
