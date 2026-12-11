import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { eq } from 'drizzle-orm';

import { db, closeDb } from '../../src/db/index.js';

import {
  assets,
  assetLocations,
  organizations,
  tickets,
} from '../../src/db/schema/index.js';

import { createAsset } from '../../src/modules/assets/assets.service.js';
import {
  createTicket,
  TicketCreationError,
} from '../../src/modules/tickets/tickets.service.js';

import { createTestIdentity } from './fixtures.js';

describe('Ticket creation integration', () => {
  let identity: Awaited<ReturnType<typeof createTestIdentity>>;
  let publicId: string;
  let assetId: string;

  beforeEach(async () => {
    identity = await createTestIdentity();

    const result = await createAsset({
      userId: identity.user.id,
      organizationId: identity.organization.id,
      name: 'Test Air Conditioner',
      category: 'HVAC',
      location: 'Building A, Floor 2',
    });

    publicId = result.qrCode.publicId;
    assetId = result.asset.id;
  });

  afterEach(async () => {
    await identity.cleanup();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('should create a ticket linked to the QR asset and organization', async () => {
    const ticket = await createTicket({
      publicId,
      reporterName: 'John Doe',
      reporterEmail: 'john@example.com',
      reporterPhone: '+358401234567',
      description: 'Air conditioner is not cooling',
    });

    expect(ticket.organizationId).toBe(identity.organization.id);
    expect(ticket.assetId).toBe(assetId);
    expect(ticket.reporterName).toBe('John Doe');
    expect(ticket.reporterEmail).toBe('john@example.com');
    expect(ticket.status).toBe('NEW');
    expect(ticket.locationSnapshot).toBe('Building A, Floor 2');
  });

  it('should preserve location snapshot after asset location changes', async () => {
    const ticket = await createTicket({
      publicId,
      reporterName: 'John Doe',
      reporterEmail: 'john@example.com',
      description: 'Air conditioner is not cooling',
    });

    await db
      .update(assetLocations)
      .set({
        validUntil: new Date(),
      })
      .where(
        eq(assetLocations.assetId, assetId),
      );

    await db
      .insert(assetLocations)
      .values({
        assetId,
        location: 'Building B, Floor 3',
      });

    const [storedTicket] = await db
      .select()
      .from(tickets)
      .where(eq(tickets.id, ticket.id))
      .limit(1);

    expect(storedTicket?.locationSnapshot).toBe(
      'Building A, Floor 2',
    );
  });

  it('should reject ticket creation for an inactive asset', async () => {
    await db
      .update(assets)
      .set({
        lifecycleStatus: 'INACTIVE',
      })
      .where(eq(assets.id, assetId));

    await expect(
      createTicket({
        publicId,
        reporterName: 'John Doe',
        reporterEmail: 'john@example.com',
        description: 'Test request',
      }),
    ).rejects.toMatchObject({
      code: 'QR_UNAVAILABLE',
    });

    const storedTickets = await db
      .select()
      .from(tickets)
      .where(eq(tickets.assetId, assetId));

    expect(storedTickets).toHaveLength(0);
  });

  it('should reject ticket creation for a suspended organization', async () => {
    await db
      .update(organizations)
      .set({
        status: 'SUSPENDED',
      })
      .where(eq(organizations.id, identity.organization.id));

    await expect(
      createTicket({
        publicId,
        reporterName: 'John Doe',
        reporterEmail: 'john@example.com',
        description: 'Test request',
      }),
    ).rejects.toThrow(TicketCreationError);

    const storedTickets = await db
      .select()
      .from(tickets)
      .where(eq(tickets.assetId, assetId));

    expect(storedTickets).toHaveLength(0);
  });
});
