
import {
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { organizations } from './organizations.js';
import { users } from './users.js';
import { sql } from 'drizzle-orm';

export const organizationRoleEnum = pgEnum('organization_role', [
  'OWNER',
  'AGENT',
]);

export const membershipStatusEnum = pgEnum('membership_status', [
  'INVITED',
  'ACTIVE',
  'REVOKED',
]);

export const organizationMemberships = pgTable(
  'organization_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, {
        onDelete: 'restrict',
      }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'restrict',
      }),

    role: organizationRoleEnum('role').notNull(),

    status: membershipStatusEnum('status')
      .notNull()
      .default('INVITED'),

    invitedAt: timestamp('invited_at', {
      withTimezone: true,
    }),

    joinedAt: timestamp('joined_at', {
      withTimezone: true,
    }),

    revokedAt: timestamp('revoked_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('organization_memberships_active_org_user_idx')
    .on(table.organizationId, table.userId)
    .where(sql`${table.status} IN ('INVITED', 'ACTIVE')`),

    index('organization_memberships_user_idx').on(table.userId),

    index('organization_memberships_org_status_idx').on(
      table.organizationId,
      table.status,
    ),
  ],
);
