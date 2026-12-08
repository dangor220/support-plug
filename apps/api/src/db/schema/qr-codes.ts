import {
  check,
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import { assets } from './assets.js';

export const qrCodeStatusEnum = pgEnum('qr_code_status', [
  'ACTIVE',
  'INACTIVE',
]);

export const qrCodes = pgTable(
  'qr_codes',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    assetId: uuid('asset_id')
      .notNull()
      .references(() => assets.id, {
        onDelete: 'restrict',
      }),

    publicId: varchar('public_id', { length: 64 })
      .notNull(),

    status: qrCodeStatusEnum('status')
      .notNull()
      .default('ACTIVE'),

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

    deactivatedAt: timestamp('deactivated_at', {
      withTimezone: true,
    }),
  },
  (table) => [
    uniqueIndex('qr_codes_public_id_unique_idx').on(table.publicId),

    index('qr_codes_asset_status_idx').on(
      table.assetId,
      table.status,
    ),
    check(
    'qr_codes_status_deactivation_check',
        sql`
            (
            ${table.status} = 'ACTIVE'
            AND ${table.deactivatedAt} IS NULL
            )
            OR
            (
            ${table.status} = 'INACTIVE'
            AND ${table.deactivatedAt} IS NOT NULL
            )
        `,
    ),
  ],
);
