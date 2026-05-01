CREATE TABLE `risk_assessments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`regencyId` int NOT NULL,
	`regencyName` varchar(255) NOT NULL,
	`riskCluster` int NOT NULL,
	`riskLevel` enum('very_low','low','medium','high','critical') NOT NULL,
	`riskScore` decimal(5,2) NOT NULL,
	`casesCount` int NOT NULL,
	`deathsCount` int NOT NULL,
	`affectedAreas` int NOT NULL,
	`frequentItems` text,
	`predictedTrend` varchar(50),
	`lastUpdated` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `risk_assessments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `patientName` varchar(255);--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `riskLevel` enum('very_low','low','medium','high','critical') DEFAULT 'medium';