CREATE TABLE "members" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"role" text NOT NULL,
	"name" text,
	"photo" text,
	"position" integer DEFAULT 100 NOT NULL,
	CONSTRAINT "members_slug_unique" UNIQUE("slug")
);
