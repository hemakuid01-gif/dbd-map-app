CREATE TABLE `login_rate_limits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`keyHash` varchar(128) NOT NULL,
	`failedCount` int NOT NULL DEFAULT 0,
	`windowStartedAt` timestamp NOT NULL,
	`lockedUntil` timestamp,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `login_rate_limits_id` PRIMARY KEY(`id`),
	CONSTRAINT `login_rate_limits_keyHash_unique` UNIQUE(`keyHash`)
);
