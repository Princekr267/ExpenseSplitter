ALTER TABLE "expense_splits" ADD COLUMN "is_cleared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "expense_splits" ADD COLUMN "cleared_reason" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "expense_splits" ADD COLUMN "cleared_amount" integer;