import {
  foreignKey,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { assets } from './assets.js';
import { organizations } from './organizations.js';
import { guestIdentities } from './guest-identities.js';

export const ticketStatusEnum = pgEnum('ticket_status', [
  'NEW',
  'TRIAGED',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
  'WAITING_FOR_CUSTOMER',
  'WAITING_EXTERNAL',
  'RESOLVED',
  'CLOSED',
  'REJECTED',
  'CANCELLED',
  'DUPLICATE',
]);

export const tickets = pgTable(
  'tickets',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, {
        onDelete: 'restrict',
      }),

    assetId: uuid('asset_id').notNull(),

    reporterName: varchar('reporter_name', {
      length: 255,
    }).notNull(),

    reporterEmail: varchar('reporter_email', {
      length: 320,
    }).notNull(),

    guestIdentityId: uuid('guest_identity_id').references(
      () => guestIdentities.id,
      {
        onDelete: 'set null',
      },
    ),

    reporterPhone: varchar('reporter_phone', {
      length: 32,
    }),

    description: text('description').notNull(),

    locationSnapshot: varchar('location_snapshot', {
      length: 500,
    }),

    status: ticketStatusEnum('status')
      .notNull()
      .default('NEW'),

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
    foreignKey({
      name: 'tickets_organization_asset_fk',
      columns: [table.organizationId, table.assetId],
      foreignColumns: [assets.organizationId, assets.id],
    }).onDelete('restrict'),

    index('tickets_organization_status_created_idx').on(
      table.organizationId,
      table.status,
      table.createdAt,
    ),

    index('tickets_guest_identity_created_idx').on(
      table.guestIdentityId,
      table.createdAt,
    ),

    index('tickets_asset_created_idx').on(
      table.assetId,
      table.createdAt,
    ),
  ],
);
