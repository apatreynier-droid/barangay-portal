r"""Idempotently create the ``profile_photos`` table (migration 018).

Safe to run more than once:

    cd backend
    .\.venv\Scripts\Activate.ps1
    python scripts\apply_profile_photos_migration.py
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import create_connection  # noqa: E402

CREATE_TABLE_SQL = """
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
"""


def main() -> None:
    connection = create_connection()
    cursor = connection.cursor()
    try:
        cursor.execute(CREATE_TABLE_SQL)
        connection.commit()
    finally:
        cursor.close()
        connection.close()

    print("Migration complete. Residents can now add a profile photo.")


if __name__ == "__main__":
    main()
