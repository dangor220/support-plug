import {
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const pendingTicketSubmissions = pgTable(
  'pending_ticket_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    publicId: varchar('public_id', {
      length: 255,
    }).notNull(),

    reporterName: varchar('reporter_name', {
      length: 255,
    }).notNull(),

    reporterEmail: varchar('reporter_email', {
      length: 320,
    }).notNull(),

    reporterPhone: varchar('reporter_phone', {
      length: 32,
    }),

    description: text('description').notNull(),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('pending_ticket_submissions_email_idx').on(
      table.reporterEmail,
    ),
    index('pending_ticket_submissions_expires_at_idx').on(
      table.expiresAt,
    ),
  ],
);
