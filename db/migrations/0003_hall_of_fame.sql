ALTER TABLE "achievements" ADD COLUMN "shelf" text DEFAULT 'problem' NOT NULL;--> statement-breakpoint
ALTER TABLE "achievements" ADD COLUMN "label" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "achievements" ADD COLUMN "placing" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "achievements" ADD COLUMN "summary" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "achievements" ADD COLUMN "photo" text;--> statement-breakpoint
ALTER TABLE "achievements" ADD COLUMN "photo_alt" text;