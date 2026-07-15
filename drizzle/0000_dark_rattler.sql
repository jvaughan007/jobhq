CREATE TABLE `contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`company` text,
	`role` text,
	`linkedin` text,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`company` text NOT NULL,
	`role` text NOT NULL,
	`url` text,
	`location` text,
	`work_mode` text,
	`comp_min` integer,
	`comp_max` integer,
	`source` text,
	`score` integer,
	`likelihood` text,
	`rationale` text,
	`stage` text DEFAULT 'sourced' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`contact_id` text,
	`first_seen_at` text,
	`last_seen_at` text,
	`times_seen` integer DEFAULT 1 NOT NULL,
	`repost_history` text DEFAULT '[]' NOT NULL,
	`ghost_job_risk` text DEFAULT 'low' NOT NULL,
	`first_reply_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`qualified_at` text,
	`applied_at` text,
	`closed_at` text,
	`notes` text
);
--> statement-breakpoint
CREATE TABLE `sequences` (
	`entity_type` text PRIMARY KEY NOT NULL,
	`next_val` integer DEFAULT 1 NOT NULL
);
