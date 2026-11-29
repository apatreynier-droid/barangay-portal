"""Reading stored profile photos (used by the profile and resident routes)."""

from __future__ import annotations

import logging

import mysql.connector
from mysql.connector import MySQLConnection

from app.core.attachments import TABLE_MISSING_ERROR

logger = logging.getLogger(__name__)

#: Sub-folder of ``settings.upload_dir`` that holds profile photos.
PROFILE_PHOTOS_SUBDIR = "profile_photos"

NOT_FOUND = "No profile photo has been added."


def _fetch(
    connection: MySQLConnection, query: str, params: tuple[object, ...] = ()
) -> list[dict[str, object]]:
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(query, params)
        return cursor.fetchall()
    except mysql.connector.Error as error:
        # Before migration 018 there is no table: nobody has a photo yet.
        if error.errno == TABLE_MISSING_ERROR:
            logger.warning(
                "profile_photos table is missing; run "
                "scripts/apply_profile_photos_migration.py"
            )
            return []
        raise
    finally:
        cursor.close()


def photo_row(
    connection: MySQLConnection, user_id: object
) -> dict[str, object] | None:
    rows = _fetch(
        connection,
        """
        SELECT original_filename, stored_filename, content_type
        FROM profile_photos
        WHERE user_id = %s
        """,
        (user_id,),
    )
    return rows[0] if rows else None


def _version(stored_filename: object) -> str:
    """Changes whenever the photo does, so browsers know to fetch it again."""
    return str(stored_filename)[:12]


def photo_version(connection: MySQLConnection, user_id: object) -> str | None:
    row = photo_row(connection, user_id)
    return _version(row["stored_filename"]) if row else None


def photo_versions(connection: MySQLConnection) -> dict[object, str]:
    """``user_id -> version`` for every user who has a photo."""
    rows = _fetch(connection, "SELECT user_id, stored_filename FROM profile_photos")
    return {row["user_id"]: _version(row["stored_filename"]) for row in rows}
