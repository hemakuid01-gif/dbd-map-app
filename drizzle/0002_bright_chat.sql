CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`regencyId` int NOT NULL,
	`regencyName` varchar(255) NOT NULL,
	`thresholdCases` int NOT NULL DEFAULT 50,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastTriggeredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertId` int NOT NULL,
	`regencyName` varchar(255) NOT NULL,
	`caseCount` int NOT NULL,
	`threshold` int NOT NULL,
	`message` text,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`isRead` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
