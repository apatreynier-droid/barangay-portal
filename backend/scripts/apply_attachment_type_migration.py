r"""Idempotently allow two images per document request (migration 017).

Adds ``request_attachments.attachment_type`` (existing images become
``purok_clearance``) and makes the unique key cover the request and the type.

Checks ``information_schema`` before each change, so it is safe to run again:

    cd backend
    .\.venv\Scripts\Activate.ps1
    python scripts\apply_attachment_type_migration.py
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import create_connection  # noqa: E402

TABLE_NAME = "request_attachments"
COLUMN_NAME = "attachment_type"
NEW_KEY = "uq_request_attachment_type"
OLD_KEY = "uq_request_attachment_request"


def main() -> None:
    connection = create_connection()
    cursor = connection.cursor()

    def exists(view: str, column: str, name: str) -> bool:
        cursor.execute(
            f"SELECT COUNT(*) FROM information_schema.{view} "
            f"WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s AND {column} = %s",
            (TABLE_NAME, name),
        )
        return cursor.fetchone()[0] > 0

    def apply(needed: bool, label: str, change: str) -> None:
        if needed:
            cursor.execute(f"ALTER TABLE `{TABLE_NAME}` {change}")
            print(f"  done: {label}")
        else:
            print(f"  skip (already done): {label}")

    try:
        apply(
            not exists("COLUMNS", "COLUMN_NAME", COLUMN_NAME),
            f"add column {COLUMN_NAME}",
            f"ADD COLUMN `{COLUMN_NAME}` varchar(20) NOT NULL "
            "DEFAULT 'purok_clearance' AFTER `request_id`",
        )
        # The new key comes first: the foreign key always needs an index.
        apply(
            not exists("STATISTICS", "INDEX_NAME", NEW_KEY),
            f"add key {NEW_KEY}",
            f"ADD UNIQUE KEY `{NEW_KEY}` (`request_id`, `{COLUMN_NAME}`)",
        )
        apply(
            exists("STATISTICS", "INDEX_NAME", OLD_KEY),
            f"drop key {OLD_KEY}",
            f"DROP INDEX `{OLD_KEY}`",
        )
        connection.commit()
    finally:
        cursor.close()
        connection.close()

    print("Migration complete. Document requests can now store two images.")


if __name__ == "__main__":
    main()
