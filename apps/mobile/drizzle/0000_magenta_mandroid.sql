CREATE TABLE `device_profile` (
	`id` integer PRIMARY KEY NOT NULL,
	`device_id` text NOT NULL,
	`short_code` text NOT NULL,
	`facility_id` text NOT NULL,
	`facility_name` text NOT NULL,
	`registered_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `recent_workers` (
	`phone` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`full_name` text NOT NULL,
	`last_login_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `worker_session` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`full_name` text NOT NULL,
	`phone` text NOT NULL,
	`role` text NOT NULL,
	`signed_in_at` text NOT NULL
);
