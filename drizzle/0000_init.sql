CREATE TABLE "rate_limits" (
	"ip_hash" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_ip_hash_window_start_pk" PRIMARY KEY("ip_hash","window_start")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_date" date NOT NULL,
	"school_id" text NOT NULL,
	"school_level" text NOT NULL,
	"ticket_type" text NOT NULL,
	"children_count" text NOT NULL,
	"line_id" text NOT NULL,
	"direction_id" text NOT NULL,
	"from_stop_id" text NOT NULL,
	"to_stop_id" text NOT NULL,
	"incident_stop_id" text NOT NULL,
	"scheduled_time" time NOT NULL,
	"problem_type" text NOT NULL,
	"vehicle_delay" text,
	"school_delay" text NOT NULL,
	"info_source" text,
	"gtfs_version" text NOT NULL
);
