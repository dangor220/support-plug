import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  text,
} from 'drizzle-orm/pg-core';

import { sql } from 'drizzle-orm';

import { organizations } from './organizations.js';

export const assetLifecycleStatusEnum = pgEnum('asset_lifecycle_status', [
  'ACTIVE',
  'INACTIVE',
  'ARCHIVED',
]);

export const assetOperationalStatusEnum = pgEnum('asset_operational_status', [
  'UNKNOWN',
  'OPERATIONAL',
  'OUT_OF_ORDER',
  'UNDER_MAINTENANCE',
]);

export const assets = pgTable(
  'assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, {
        onDelete: 'restrict',
      }),

    name: varchar('name', { length: 255 }).notNull(),

    category: varchar('category', { length: 100 }).notNull(),

    externalId: varchar('external_id', { length: 255 }),

    description: text('description'),

    attributes: jsonb('attributes')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),

    lifecycleStatus: assetLifecycleStatusEnum('lifecycle_status')
      .notNull()
      .default('ACTIVE'),

    operationalStatus: assetOperationalStatusEnum('operational_status')
      .notNull()
      .default('UNKNOWN'),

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
    index('assets_organization_idx').on(table.organizationId),

    index('assets_organization_lifecycle_status_idx').on(
      table.organizationId,
      table.lifecycleStatus,
    ),

    uniqueIndex('assets_organization_external_id_unique_idx')
      .on(table.organizationId, table.externalId)
      .where(sql`${table.externalId} IS NOT NULL`),

    uniqueIndex('assets_organization_id_unique_idx').on(
      table.organizationId,
      table.id,
    ),
  ],
);
