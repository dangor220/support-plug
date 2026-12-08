
import { sql } from 'drizzle-orm';

import {
  pgTable,
  timestamp,
  uuid,
  varchar,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    email: varchar('email', { length: 320 }).notNull(),

    emailVerifiedAt: timestamp('email_verified_at', {
      withTimezone: true,
    }),

    name: varchar('name', { length: 255 }),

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
    uniqueIndex('users_email_unique_idx').on(
      sql`lower(${table.email})`,
    ),
  ],
);
