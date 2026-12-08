import { sql } from 'drizzle-orm';

import {
  check,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { assets } from './assets.js';

export const assetLocations = pgTable(
  'asset_locations',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    assetId: uuid('asset_id')
      .notNull()
      .references(() => assets.id, {
        onDelete: 'restrict',
      }),

    location: varchar('location', { length: 500 }).notNull(),

    validFrom: timestamp('valid_from', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    validUntil: timestamp('valid_until', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('asset_locations_one_current_per_asset_idx')
      .on(table.assetId)
      .where(sql`${table.validUntil} IS NULL`),

    index('asset_locations_asset_history_idx').on(
      table.assetId,
      table.validFrom,
    ),
    check(
      'asset_locations_valid_period_check',
      sql`${table.validUntil} IS NULL OR ${table.validUntil} > ${table.validFrom}`,
    ),
  ],
);
