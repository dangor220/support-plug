CREATE TYPE "public"."ticket_status" AS ENUM('NEW', 'TRIAGED', 'IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED', 'REJECTED', 'CANCELLED', 'DUPLICATE');--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	"reporter_name" varchar(255) NOT NULL,
	"reporter_email" varchar(320) NOT NULL,
	"reporter_phone" varchar(32),
	"description" text NOT NULL,
	"location_snapshot" varchar(500),
	"status" "ticket_status" DEFAULT 'NEW' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tickets_organization_status_created_idx" ON "tickets" USING btree ("organization_id","status","created_at");--> statement-breakpoint
CREATE INDEX "tickets_asset_created_idx" ON "tickets" USING btree ("asset_id","created_at");