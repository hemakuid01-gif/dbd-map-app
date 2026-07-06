ALTER TABLE `dbd_cases` ADD `dateOfBirth` date;--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `gender` enum('male','female','other');--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `identityNumber` varchar(50);--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `address` text;--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `travelHistory` text;