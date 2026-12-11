import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';

import { db } from '../../src/db/index.js';

import {
  assets,
  assetLocations,
  organizationMemberships,
  organizations,
  qrCodes,
  tickets,
  users,
} from '../../src/db/schema/index.js';

type FixtureOptions = {
  role?: 'OWNER' | 'AGENT';
  status?: 'INVITED' | 'ACTIVE' | 'REVOKED';
};

export async function createTestIdentity(options: FixtureOptions = {}) {
  const uniqueId = randomUUID();

  const [organization] = await db
    .insert(organizations)
    .values({
      name: `Integration Test Organization ${uniqueId}`,
    })
    .returning();

  if (!organization) {
    throw new Error('Failed to create test organization');
  }

  const [user] = await db
    .insert(users)
    .values({
      email: `integration-${uniqueId}@supportplug.test`,
      name: 'Integration Test User',
    })
    .returning();

  if (!user) {
    throw new Error('Failed to create test user');
  }

  const [membership] = await db
    .insert(organizationMemberships)
    .values({
      organizationId: organization.id,
      userId: user.id,
      role: options.role ?? 'OWNER',
      status: options.status ?? 'ACTIVE',
    })
    .returning();

  if (!membership) {
    throw new Error('Failed to create test membership');
  }

  async function cleanup() {
    await db.transaction(async (tx) => {
      const organizationAssets = tx
        .select({ id: assets.id })
        .from(assets)
        .where(eq(assets.organizationId, organization.id));

      await tx
        .delete(qrCodes)
        .where(inArray(qrCodes.assetId, organizationAssets));

      await tx
        .delete(tickets)
        .where(eq(tickets.organizationId, organization.id));

      await tx
        .delete(assetLocations)
        .where(inArray(assetLocations.assetId, organizationAssets));

      await tx.delete(assets).where(eq(assets.organizationId, organization.id));

      await tx
        .delete(organizationMemberships)
        .where(eq(organizationMemberships.id, membership.id));

      await tx.delete(users).where(eq(users.id, user.id));

      await tx
        .delete(organizations)
        .where(eq(organizations.id, organization.id));
    });
  }

  return {
    organization,
    user,
    membership,
    cleanup,
  };
}
