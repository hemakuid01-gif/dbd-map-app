CREATE TABLE `case_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`action` enum('created','updated','deleted','verified') NOT NULL,
	`changedBy` int NOT NULL,
	`previousData` text,
	`newData` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `case_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dbd_cases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`regencyId` int NOT NULL,
	`provinceId` int NOT NULL,
	`latitude` decimal(10,8) NOT NULL,
	`longitude` decimal(11,8) NOT NULL,
	`casesCount` int NOT NULL DEFAULT 1,
	`deathsCount` int NOT NULL DEFAULT 0,
	`severity` enum('low','medium','high','critical') NOT NULL,
	`reportDate` date NOT NULL,
	`description` text,
	`reportedBy` int NOT NULL,
	`isVerified` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dbd_cases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `provinces` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`code` varchar(10) NOT NULL,
	`latitude` decimal(10,8) NOT NULL,
	`longitude` decimal(11,8) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `provinces_id` PRIMARY KEY(`id`),
	CONSTRAINT `provinces_name_unique` UNIQUE(`name`),
	CONSTRAINT `provinces_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `regencies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`code` varchar(10) NOT NULL,
	`provinceId` int NOT NULL,
	`latitude` decimal(10,8) NOT NULL,
	`longitude` decimal(11,8) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `regencies_id` PRIMARY KEY(`id`),
	CONSTRAINT `regencies_code_unique` UNIQUE(`code`)
);
