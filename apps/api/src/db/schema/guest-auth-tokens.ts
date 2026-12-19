import {
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { pendingTicketSubmissions } from './pending-ticket-submissions.js';

export const guestAuthTokenPurposeEnum = pgEnum(
  'guest_auth_token_purpose',
  [
    'SUBMISSION_CONFIRMATION',
    'GUEST_SIGN_IN',
  ],
);

export const guestAuthTokens = pgTable(
  'guest_auth_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    email: varchar('email', {
      length: 320,
    }).notNull(),

    tokenHash: varchar('token_hash', {
      length: 64,
    }).notNull(),

    purpose: guestAuthTokenPurposeEnum('purpose').notNull(),

    pendingSubmissionId: uuid('pending_submission_id').references(
      () => pendingTicketSubmissions.id,
      {
        onDelete: 'cascade',
      },
    ),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    consumedAt: timestamp('consumed_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('guest_auth_tokens_token_hash_unique_idx').on(
      table.tokenHash,
    ),
    index('guest_auth_tokens_email_purpose_idx').on(
      table.email,
      table.purpose,
    ),
    index('guest_auth_tokens_expires_at_idx').on(
      table.expiresAt,
    ),
  ],
);
