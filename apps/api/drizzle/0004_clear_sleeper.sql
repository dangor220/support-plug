CREATE TYPE "public"."qr_code_status" AS ENUM('ACTIVE', 'INACTIVE');--> statement-breakpoint
CREATE TABLE "qr_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"asset_id" uuid NOT NULL,
	"public_id" varchar(64) NOT NULL,
	"status" "qr_code_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deactivated_at" timestamp with time zone,
	CONSTRAINT "qr_codes_status_deactivation_check" CHECK (
            (
            "qr_codes"."status" = 'ACTIVE'
            AND "qr_codes"."deactivated_at" IS NULL
            )
            OR
            (
            "qr_codes"."status" = 'INACTIVE'
            AND "qr_codes"."deactivated_at" IS NOT NULL
            )
        )
);
--> statement-breakpoint
ALTER TABLE "qr_codes" ADD CONSTRAINT "qr_codes_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "qr_codes_public_id_unique_idx" ON "qr_codes" USING btree ("public_id");--> statement-breakpoint
CREATE INDEX "qr_codes_asset_status_idx" ON "qr_codes" USING btree ("asset_id","status");