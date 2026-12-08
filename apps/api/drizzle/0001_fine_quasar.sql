CREATE TYPE "public"."asset_lifecycle_status" AS ENUM('ACTIVE', 'INACTIVE', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."asset_operational_status" AS ENUM('UNKNOWN', 'OPERATIONAL', 'OUT_OF_ORDER', 'UNDER_MAINTENANCE');--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"category" varchar(100) NOT NULL,
	"external_id" varchar(255),
	"description" text,
	"attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"lifecycle_status" "asset_lifecycle_status" DEFAULT 'ACTIVE' NOT NULL,
	"operational_status" "asset_operational_status" DEFAULT 'UNKNOWN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assets_organization_idx" ON "assets" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "assets_organization_lifecycle_status_idx" ON "assets" USING btree ("organization_id","lifecycle_status");--> statement-breakpoint
CREATE UNIQUE INDEX "assets_organization_external_id_unique_idx" ON "assets" USING btree ("organization_id","external_id") WHERE "assets"."external_id" IS NOT NULL;