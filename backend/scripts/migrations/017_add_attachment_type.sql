-- Migration 017: two images per document request.
--
-- A request now carries a Purok Clearance and a valid ID. attachment_type tells
-- them apart; images uploaded earlier become 'purok_clearance'. The
-- one-per-request key is replaced by one per request and type.
--
-- Idempotent apply (recommended):
--   cd backend
--   .\.venv\Scripts\Activate.ps1
--   python scripts\apply_attachment_type_migration.py
--
-- One-off apply:
--   mysql -u root -p < backend/scripts/migrations/017_add_attachment_type.sql

USE `barangay_portal`;

ALTER TABLE `request_attachments`
  ADD COLUMN `attachment_type` varchar(20) NOT NULL DEFAULT 'purok_clearance'
  AFTER `request_id`;

ALTER TABLE `request_attachments`
  ADD UNIQUE KEY `uq_request_attachment_type` (`request_id`, `attachment_type`);

ALTER TABLE `request_attachments`
  DROP INDEX `uq_request_attachment_request`;
