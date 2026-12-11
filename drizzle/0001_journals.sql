CREATE TABLE "journal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Backfill (hand-written): every existing user gets a default journal holding all their entries.
INSERT INTO "journal" ("user_id", "name", "is_default") SELECT "id", 'Journal', true FROM "user";--> statement-breakpoint
ALTER TABLE "entry" ADD COLUMN "journal_id" uuid;--> statement-breakpoint
UPDATE "entry" SET "journal_id" = "journal"."id" FROM "journal" WHERE "journal"."user_id" = "entry"."user_id" AND "journal"."is_default";--> statement-breakpoint
ALTER TABLE "entry" ALTER COLUMN "journal_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "preference" ADD COLUMN "active_journal_id" uuid;--> statement-breakpoint
ALTER TABLE "journal" ADD CONSTRAINT "journal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "journal_user_id_idx" ON "journal" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "journal_one_default_per_user" ON "journal" USING btree ("user_id") WHERE "journal"."is_default";--> statement-breakpoint
ALTER TABLE "entry" ADD CONSTRAINT "entry_journal_id_journal_id_fk" FOREIGN KEY ("journal_id") REFERENCES "public"."journal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preference" ADD CONSTRAINT "preference_active_journal_id_journal_id_fk" FOREIGN KEY ("active_journal_id") REFERENCES "public"."journal"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entry_journal_id_idx" ON "entry" USING btree ("journal_id");