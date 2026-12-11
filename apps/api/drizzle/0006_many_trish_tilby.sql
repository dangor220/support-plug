CREATE UNIQUE INDEX "assets_organization_id_unique_idx"
ON "assets" USING btree ("organization_id", "id");
--> statement-breakpoint
ALTER TABLE "tickets"
DROP CONSTRAINT "tickets_asset_id_assets_id_fk";
--> statement-breakpoint
ALTER TABLE "tickets"
ADD CONSTRAINT "tickets_organization_asset_fk"
FOREIGN KEY ("organization_id", "asset_id")
REFERENCES "public"."assets"("organization_id", "id")
ON DELETE restrict ON UPDATE no action;
