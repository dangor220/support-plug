ALTER TYPE "public"."ticket_status" ADD VALUE 'WAITING_FOR_CUSTOMER' BEFORE 'RESOLVED';--> statement-breakpoint
ALTER TYPE "public"."ticket_status" ADD VALUE 'WAITING_EXTERNAL' BEFORE 'RESOLVED';