CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`patientId` int,
	`cameraId` varchar(20),
	`type` enum('critical','warning','info') NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`eventType` enum('fall','immobility','eye_closure','unconsciousness','movement','max_wait_time','vital_abnormal','other') NOT NULL,
	`isRead` boolean NOT NULL DEFAULT false,
	`isResolved` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`resolvedAt` timestamp,
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(50) NOT NULL,
	`entityId` int,
	`changes` json,
	`ipAddress` varchar(45),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `camera_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cameraId` varchar(20) NOT NULL,
	`eventType` enum('fall','immobility','eye_closure','unconsciousness','movement','normal') NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'low',
	`personDetected` int NOT NULL DEFAULT 0,
	`confidence` decimal(5,2) DEFAULT '0.00',
	`metadata` json,
	`isProcessed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `camera_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `camera_status` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cameraId` varchar(20) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`isOnline` boolean NOT NULL DEFAULT false,
	`lastHeartbeat` timestamp,
	`personCount` int NOT NULL DEFAULT 0,
	`lastAlert` timestamp,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `camera_status_id` PRIMARY KEY(`id`),
	CONSTRAINT `camera_status_cameraId_unique` UNIQUE(`cameraId`)
);
--> statement-breakpoint
CREATE TABLE `doctors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`specialization` varchar(100) NOT NULL,
	`status` enum('available','busy','break','round') NOT NULL DEFAULT 'available',
	`patientsAssigned` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `doctors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `kiosk_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` varchar(100) NOT NULL,
	`patientId` int,
	`step` int NOT NULL DEFAULT 1,
	`physiologicalData` json,
	`triageResult` enum('I','II','III','IV'),
	`status` enum('active','completed','abandoned') NOT NULL DEFAULT 'active',
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `kiosk_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `kiosk_sessions_sessionId_unique` UNIQUE(`sessionId`)
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`firstName` varchar(100) NOT NULL,
	`lastName` varchar(100) NOT NULL,
	`documentId` varchar(20) NOT NULL,
	`age` int NOT NULL,
	`gender` enum('M','F','O') NOT NULL,
	`triageLevel` enum('I','II','III','IV') NOT NULL DEFAULT 'IV',
	`status` enum('waiting','attending','discharged','admitted') NOT NULL DEFAULT 'waiting',
	`arrivalTime` timestamp NOT NULL DEFAULT (now()),
	`assignedDoctor` int,
	`reason` text,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patients_id` PRIMARY KEY(`id`),
	CONSTRAINT `patients_documentId_unique` UNIQUE(`documentId`)
);
--> statement-breakpoint
CREATE TABLE `system_config` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text,
	`description` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `system_config_id` PRIMARY KEY(`id`),
	CONSTRAINT `system_config_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `vital_signs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`patientId` int NOT NULL,
	`heartRate` int,
	`spO2` decimal(5,2),
	`systolicBP` int,
	`diastolicBP` int,
	`respiratoryRate` int,
	`temperature` decimal(5,2),
	`consciousnessLevel` enum('alert','verbal','pain','unresponsive') DEFAULT 'alert',
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vital_signs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('admin','doctor','kiosk','camera_1','camera_2','camera_3','camera_4') NOT NULL DEFAULT 'doctor';