CREATE TABLE `fasyankes` (
  `id` int AUTO_INCREMENT NOT NULL,
  `name` varchar(255) NOT NULL,
  `type` varchar(100) NOT NULL,
  `address` text,
  `phone` varchar(20),
  `regencyId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fasyankes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `puskesmas` (
  `id` int AUTO_INCREMENT NOT NULL,
  `name` varchar(255) NOT NULL,
  `address` text,
  `phone` varchar(20),
  `regencyId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `puskesmas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `puskesmasId` int;
--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `fasyankesId` int;
--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `age` int;
--> statement-breakpoint
ALTER TABLE `dbd_cases` ADD `weight` decimal(5,2);
