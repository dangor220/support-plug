import { and, eq, isNull } from 'drizzle-orm';

import type { db } from '../../db/index.js';

import {
  assets,
  assetLocations,
  organizations,
  qrCodes,
  tickets,
} from '../../db/schema/index.js';

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export async function findTicketCreationContext(
  tx: Transaction,
  publicId: string,
) {
  const [context] = await tx
    .select({
      qrStatus: qrCodes.status,
      assetId: assets.id,
      organizationId: assets.organizationId,
      assetLifecycleStatus: assets.lifecycleStatus,
      organizationStatus: organizations.status,
      location: assetLocations.location,
    })
    .from(qrCodes)
    .innerJoin(
      assets,
      eq(qrCodes.assetId, assets.id),
    )
    .innerJoin(
      organizations,
      eq(assets.organizationId, organizations.id),
    )
    .leftJoin(
      assetLocations,
      and(
        eq(assetLocations.assetId, assets.id),
        isNull(assetLocations.validUntil),
      ),
    )
    .where(eq(qrCodes.publicId, publicId))
    .limit(1);

  return context ?? null;
}

type InsertTicketInput = {
  organizationId: string;
  assetId: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone?: string | null;
  description: string;
  locationSnapshot: string | null;
};

export async function insertTicket(
  tx: Transaction,
  input: InsertTicketInput,
) {
  const [ticket] = await tx
    .insert(tickets)
    .values({
      organizationId: input.organizationId,
      assetId: input.assetId,
      reporterName: input.reporterName,
      reporterEmail: input.reporterEmail,
      reporterPhone: input.reporterPhone ?? null,
      description: input.description,
      locationSnapshot: input.locationSnapshot,
    })
    .returning();

  if (!ticket) {
    throw new Error('Failed to create ticket');
  }

  return ticket;
}
