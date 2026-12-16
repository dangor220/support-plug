CREATE TYPE "public"."guest_auth_token_purpose" AS ENUM('SUBMISSION_CONFIRMATION', 'GUEST_SIGN_IN');--> statement-breakpoint
CREATE TABLE "guest_identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pending_ticket_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(255) NOT NULL,
	"reporter_name" varchar(255) NOT NULL,
	"reporter_email" varchar(320) NOT NULL,
	"reporter_phone" varchar(32),
	"description" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guest_auth_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"purpose" "guest_auth_token_purpose" NOT NULL,
	"pending_submission_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guest_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guest_identity_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guest_auth_tokens" ADD CONSTRAINT "guest_auth_tokens_pending_submission_id_pending_ticket_submissions_id_fk" FOREIGN KEY ("pending_submission_id") REFERENCES "public"."pending_ticket_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_sessions" ADD CONSTRAINT "guest_sessions_guest_identity_id_guest_identities_id_fk" FOREIGN KEY ("guest_identity_id") REFERENCES "public"."guest_identities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "guest_identities_email_unique_idx" ON "guest_identities" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "guest_identities_created_at_idx" ON "guest_identities" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "pending_ticket_submissions_email_idx" ON "pending_ticket_submissions" USING btree ("reporter_email");--> statement-breakpoint
CREATE INDEX "pending_ticket_submissions_expires_at_idx" ON "pending_ticket_submissions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "guest_auth_tokens_token_hash_unique_idx" ON "guest_auth_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "guest_auth_tokens_email_purpose_idx" ON "guest_auth_tokens" USING btree ("email","purpose");--> statement-breakpoint
CREATE INDEX "guest_auth_tokens_expires_at_idx" ON "guest_auth_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "guest_sessions_token_hash_unique_idx" ON "guest_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "guest_sessions_identity_idx" ON "guest_sessions" USING btree ("guest_identity_id");--> statement-breakpoint
CREATE INDEX "guest_sessions_expires_at_idx" ON "guest_sessions" USING btree ("expires_at");