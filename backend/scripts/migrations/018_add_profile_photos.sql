-- Migration 018: profile photos.
--
-- One optional photo per user. The file is stored in
-- backend/uploads/profile_photos/ (or Cloudinary) under `stored_filename`.
--
-- Idempotent apply (recommended):
--   cd backend
--   .\.venv\Scripts\Activate.ps1
--   python scripts\apply_profile_photos_migration.py
--
-- One-off apply:
--   mysql -u root -p < backend/scripts/migrations/018_add_profile_photos.sql

USE `barangay_portal`;

CREATE TABLE IF NOT EXISTS `profile_photos` (
  `user_id` int(11) NOT NULL,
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
