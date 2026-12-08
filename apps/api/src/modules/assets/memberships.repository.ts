import { and, eq } from 'drizzle-orm';

import type { db } from '../../db/index.js';
import { organizationMemberships } from '../../db/schema/index.js';

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export async function hasActiveOwnerMembership(
  tx: Transaction,
  input: {
    userId: string;
    organizationId: string;
  },
): Promise<boolean> {
  const [membership] = await tx
    .select({
      id: organizationMemberships.id,
    })
    .from(organizationMemberships)
    .where(
      and(
        eq(organizationMemberships.userId, input.userId),
        eq(
          organizationMemberships.organizationId,
          input.organizationId,
        ),
        eq(organizationMemberships.role, 'OWNER'),
        eq(organizationMemberships.status, 'ACTIVE'),
      ),
    )
    .limit(1);

  return Boolean(membership);
}
