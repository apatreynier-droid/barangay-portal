-- TiDB-compatible schema including migrations 001-016 (generated from the live
-- TiDB database via SHOW CREATE TABLE). TiDB cannot add AUTO_INCREMENT with
-- ALTER TABLE, so keys are inline here.
SET FOREIGN_KEY_CHECKS = 0;
CREATE DATABASE IF NOT EXISTS `barangay_portal` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `barangay_portal`;
CREATE TABLE `activity_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `actor_name` varchar(150) COLLATE utf8mb4_general_ci NOT NULL,
  `actor_role` varchar(50) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'system',
  `action_type` enum('Approve','Reject','Status','Update','Create','Login','Delete') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Update',
  `action` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `target_type` varchar(50) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'System',
  `target` varchar(255) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'System',
  `ip_address` varchar(45) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_activity_user` (`user_id`),
  KEY `activity_created_lookup` (`created_at`),
  CONSTRAINT `fk_activity_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=90001;
CREATE TABLE `auth_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `token_hash` char(64) COLLATE utf8mb4_general_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `token_hash` (`token_hash`),
  KEY `fk_session_user` (`user_id`),
  KEY `active_session_lookup` (`user_id`,`expires_at`,`revoked_at`),
  CONSTRAINT `fk_session_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=90001;
CREATE TABLE `document_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `document_name` varchar(150) COLLATE utf8mb4_general_ci NOT NULL,
  `description` text COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fee` decimal(10,2) NOT NULL DEFAULT '100.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `document_name` (`document_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=30004;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `message` text COLLATE utf8mb4_general_ci NOT NULL,
  `notification_type` enum('request','announcement','system','registration') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'system',
  `related_request_id` int DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `dedupe_key` varchar(191) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_notification_dedupe` (`dedupe_key`),
  KEY `fk_notification_user` (`user_id`),
  KEY `fk_notification_request` (`related_request_id`),
  CONSTRAINT `fk_notification_request` FOREIGN KEY (`related_request_id`) REFERENCES `requests` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_notification_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=60001;
CREATE TABLE `password_reset_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `token_hash` char(64) COLLATE utf8mb4_general_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `requested_ip` varchar(45) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `token_hash` (`token_hash`),
  KEY `fk_password_reset_user` (`user_id`),
  KEY `password_reset_lookup` (`user_id`,`expires_at`),
  CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
CREATE TABLE `pothole_detections` (
  `id` int NOT NULL AUTO_INCREMENT,
  `report_id` int NOT NULL,
  `detection_number` smallint unsigned NOT NULL,
  `confidence` decimal(5,4) NOT NULL,
  `x_min` decimal(8,2) NOT NULL,
  `y_min` decimal(8,2) NOT NULL,
  `x_max` decimal(8,2) NOT NULL,
  `y_max` decimal(8,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_pothole_detection_number` (`report_id`,`detection_number`),
  CONSTRAINT `fk_pothole_detection_report` FOREIGN KEY (`report_id`) REFERENCES `pothole_reports` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
CREATE TABLE `pothole_report_updates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `report_id` int NOT NULL,
  `changed_by` int DEFAULT NULL,
  `old_status` enum('pending','verified','under_maintenance','resolved','rejected') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `new_status` enum('pending','verified','under_maintenance','resolved','rejected') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `remark` text COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_pothole_update_report` (`report_id`),
  KEY `fk_pothole_update_user` (`changed_by`),
  CONSTRAINT `fk_pothole_update_report` FOREIGN KEY (`report_id`) REFERENCES `pothole_reports` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pothole_update_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
CREATE TABLE `pothole_reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `report_number` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `user_id` int NOT NULL,
  `purok` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `road_name` varchar(150) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `location_description` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `notes` text COLLATE utf8mb4_general_ci DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `gps_accuracy_m` decimal(9,2) DEFAULT NULL,
  `location_source` enum('gps','manual','photo') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `location_captured_at` timestamp NULL DEFAULT NULL,
  `resolved_address` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `status` enum('pending','verified','under_maintenance','resolved','rejected') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `photo_original_filename` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `photo_stored_filename` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `photo_content_type` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `photo_file_size` int unsigned NOT NULL,
  `detection_status` enum('completed','failed','not_run') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'not_run',
  `detection_count` int unsigned DEFAULT NULL,
  `detection_threshold` decimal(4,3) DEFAULT NULL,
  `detection_model` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `annotated_stored_filename` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `verified_defect_count` int unsigned DEFAULT NULL,
  `duplicate_of_report_id` int DEFAULT NULL,
  `reported_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_pothole_report_number` (`report_number`),
  UNIQUE KEY `uq_pothole_photo_stored` (`photo_stored_filename`),
  KEY `idx_pothole_user` (`user_id`),
  KEY `idx_pothole_status` (`status`),
  KEY `idx_pothole_purok` (`purok`),
  KEY `idx_pothole_reported_at` (`reported_at`),
  KEY `fk_pothole_duplicate_of` (`duplicate_of_report_id`),
  CONSTRAINT `fk_pothole_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pothole_duplicate_of` FOREIGN KEY (`duplicate_of_report_id`) REFERENCES `pothole_reports` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
CREATE TABLE `registration_emails` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `event_type` enum('registered','approved','rejected') COLLATE utf8mb4_general_ci NOT NULL,
  `delivery_status` enum('pending','sending','sent','failed','skipped') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `recipient_email` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  `last_error` varchar(500) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `next_attempt_at` timestamp NULL DEFAULT NULL,
  `claimed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `sent_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_registration_email` (`user_id`,`event_type`),
  KEY `registration_email_due` (`delivery_status`,`next_attempt_at`),
  CONSTRAINT `fk_registration_email_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=60001;
CREATE TABLE `request_attachments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `request_id` int NOT NULL,
  `attachment_type` varchar(20) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'purok_clearance',
  `original_filename` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `stored_filename` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `content_type` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `file_size` int unsigned NOT NULL,
  `uploaded_by` int DEFAULT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_request_attachment_type` (`request_id`,`attachment_type`),
  UNIQUE KEY `uq_request_attachment_stored` (`stored_filename`),
  KEY `fk_request_attachment_user` (`uploaded_by`),
  CONSTRAINT `fk_request_attachment_request` FOREIGN KEY (`request_id`) REFERENCES `requests` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_request_attachment_user` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=30001;
CREATE TABLE `request_status_emails` (
  `id` int NOT NULL AUTO_INCREMENT,
  `request_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `status` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `delivery_status` enum('pending','sent','failed','skipped','duplicate') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `recipient_email` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `error_message` varchar(500) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `sent_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_request_status_email` (`request_id`,`status`),
  KEY `fk_rse_request` (`request_id`),
  KEY `fk_rse_user` (`user_id`),
  CONSTRAINT `fk_rse_request` FOREIGN KEY (`request_id`) REFERENCES `requests` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rse_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=30001;
CREATE TABLE `request_status_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `request_id` int NOT NULL,
  `old_status` enum('Pending','Approved','Processing','Ready for Pickup','Completed','Rejected') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `new_status` enum('Pending','Approved','Processing','Ready for Pickup','Completed','Rejected') COLLATE utf8mb4_general_ci NOT NULL,
  `changed_by` int DEFAULT NULL,
  `remarks` text COLLATE utf8mb4_general_ci DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_history_request` (`request_id`),
  KEY `fk_history_user` (`changed_by`),
  CONSTRAINT `fk_history_request` FOREIGN KEY (`request_id`) REFERENCES `requests` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_history_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=30001;
CREATE TABLE `requests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `request_number` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `user_id` int NOT NULL,
  `document_type_id` int NOT NULL,
  `purpose` text COLLATE utf8mb4_general_ci NOT NULL,
  `status` enum('Pending','Approved','Processing','Ready for Pickup','Completed','Rejected') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Pending',
  `admin_remarks` text COLLATE utf8mb4_general_ci DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_updated` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `completed_at` timestamp NULL DEFAULT NULL,
  `pickup_date` date DEFAULT NULL,
  `pickup_time` time DEFAULT NULL,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `request_number` (`request_number`),
  KEY `fk_request_user` (`user_id`),
  KEY `fk_request_document` (`document_type_id`),
  KEY `request_history_lookup` (`user_id`,`status`,`last_updated`),
  CONSTRAINT `fk_request_document` FOREIGN KEY (`document_type_id`) REFERENCES `document_types` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_request_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=30001;
CREATE TABLE `resident_profiles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `first_name` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `middle_name` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `suffix` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `place_of_birth` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `sex` enum('Male','Female') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `civil_status` enum('Single','Married','Widowed','Separated','Annulled') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nationality` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `religion` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `voter_status` enum('Registered Voter','Not Yet Registered') COLLATE utf8mb4_general_ci DEFAULT NULL,
  `house_no` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `street` varchar(150) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `purok` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `years_of_residency` smallint unsigned DEFAULT NULL,
  `occupation` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `employer` varchar(150) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `emergency_contact_name` varchar(150) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `emergency_contact_relationship` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `emergency_contact_number` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `emergency_contact_address` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `contact_number` varchar(20) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `fk_profile_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=60001;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `role` enum('resident','staff','admin','super_admin') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'resident',
  `account_status` enum('active','inactive','suspended','pending','rejected') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `reviewed_by` int DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `rejection_reason` varchar(1000) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `email` (`email`),
  KEY `fk_users_reviewed_by` (`reviewed_by`),
  CONSTRAINT `fk_users_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=60001;
INSERT INTO document_types (document_name, description, fee, is_active) VALUES ('Business Permit','Barangay business clearance required to operate a business within the barangay.',100.00,1);
INSERT INTO document_types (document_name, description, fee, is_active) VALUES ('Certificate of Indigency','Certifies that the resident belongs to a low-income household, for financial, medical or legal assistance.',0.00,1);
INSERT INTO document_types (document_name, description, fee, is_active) VALUES ('Travel Pass','Certifies the resident''s identity and residency for travel outside the barangay.',100.00,1);

CREATE TABLE `profile_photos` (
  `user_id` int NOT NULL,
  `original_filename` varchar(255) NOT NULL,
  `stored_filename` varchar(64) NOT NULL,
  `content_type` varchar(50) NOT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_profile_photo_stored` (`stored_filename`),
  CONSTRAINT `fk_profile_photo_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
