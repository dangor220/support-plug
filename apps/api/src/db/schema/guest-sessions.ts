import {
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { guestIdentities } from './guest-identities.js';

export const guestSessions = pgTable(
  'guest_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    guestIdentityId: uuid('guest_identity_id')
      .notNull()
      .references(() => guestIdentities.id, {
        onDelete: 'cascade',
      }),

    tokenHash: varchar('token_hash', {
      length: 64,
    }).notNull(),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    revokedAt: timestamp('revoked_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('guest_sessions_token_hash_unique_idx').on(
      table.tokenHash,
    ),
    index('guest_sessions_identity_idx').on(
      table.guestIdentityId,
    ),
    index('guest_sessions_expires_at_idx').on(
      table.expiresAt,
    ),
  ],
);
