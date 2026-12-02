-- Heimweg: neues Feld "Weg" und neutral benannte Folgenfrage.
-- Bestehende Datensätze bekommen trip_type = 'to_school'. Der Standardwert
-- wird danach entfernt, damit neue Meldungen den Weg immer angeben müssen.
ALTER TABLE "reports" RENAME COLUMN "school_delay" TO "arrival_delay";--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "trip_type" text DEFAULT 'to_school' NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ALTER COLUMN "trip_type" DROP DEFAULT;
