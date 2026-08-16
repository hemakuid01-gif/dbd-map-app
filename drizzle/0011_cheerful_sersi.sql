ALTER TABLE `users` ADD `organizationRole` enum('dinkes_admin','facility_admin','facility_staff') DEFAULT 'facility_staff' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `facilityKind` enum('puskesmas','fasyankes');--> statement-breakpoint
ALTER TABLE `users` ADD `facilityId` int;--> statement-breakpoint
ALTER TABLE `users` ADD `createdBy` int;--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;