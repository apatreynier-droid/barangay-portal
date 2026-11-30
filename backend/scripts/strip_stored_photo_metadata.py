r"""Remove location, time and camera details from images stored earlier.

New uploads are cleaned automatically; this handles the ones saved before that.
Works with the local upload folder and with Cloudinary (CLOUDINARY_URL).

    cd backend
    python scripts\strip_stored_photo_metadata.py            (report only)
    python scripts\strip_stored_photo_metadata.py --apply    (rewrite images)

--apply permanently replaces each affected image, so back up the uploads first.
The map coordinates already saved with pothole reports are not touched.
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

import mysql.connector

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.attachments import (  # noqa: E402
    REQUEST_ATTACHMENTS_SUBDIR,
    read_stored_bytes,
    resolve_stored_path,
)
from app.core.config import settings  # noqa: E402
from app.core.database import create_connection  # noqa: E402
from app.core.image_metadata import UnreadableImage, strip_metadata  # noqa: E402
from app.features.potholes.common import POTHOLE_PHOTOS_SUBDIR  # noqa: E402
from app.features.profile.photos import PROFILE_PHOTOS_SUBDIR  # noqa: E402

#: (folder, table, filename column, file size column or None)
SOURCES = (
    (REQUEST_ATTACHMENTS_SUBDIR, "request_attachments", "stored_filename", "file_size"),
    (POTHOLE_PHOTOS_SUBDIR, "pothole_reports", "photo_stored_filename", "photo_file_size"),
    (PROFILE_PHOTOS_SUBDIR, "profile_photos", "stored_filename", None),
)


def replace_image(subdir: str, name: str, data: bytes) -> None:
    if settings.cloudinary_url:
        import cloudinary.uploader

        cloudinary.uploader.upload(
            data,
            public_id=f"barangay_portal/{subdir}/{name.rsplit('.', 1)[0]}",
            type="private",
            resource_type="image",
            overwrite=True,
            invalidate=True,
        )
        return

    path = resolve_stored_path(name, subdir)
    if path is None:
        raise OSError("file is missing")
    # Written beside the original and swapped in, so a failure keeps the original.
    temporary = path.with_name(f"{path.name}.cleaning")
    temporary.write_bytes(data)
    os.replace(temporary, path)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--apply", action="store_true", help="rewrite the images")
    apply = parser.parse_args().apply

    connection = create_connection()
    problems = 0
    try:
        for subdir, table, column, size_column in SOURCES:
            cursor = connection.cursor()
            try:
                cursor.execute(f"SELECT {column} FROM {table}")
                names = [str(row[0]) for row in cursor.fetchall()]
            except mysql.connector.Error as error:
                print(f"{table}: could not be read ({error})")
                problems += 1
                continue
            finally:
                cursor.close()

            affected = 0
            for name in names:
                try:
                    data = read_stored_bytes(name, subdir)
                    if data is None:
                        raise OSError("file is missing")
                    cleaned = strip_metadata(data)
                    if cleaned == data:
                        continue
                    affected += 1
                    if apply:
                        replace_image(subdir, name, cleaned)
                        if size_column:
                            cursor = connection.cursor()
                            cursor.execute(
                                f"UPDATE {table} SET {size_column} = %s WHERE {column} = %s",
                                (len(cleaned), name),
                            )
                            cursor.close()
                            connection.commit()
                except (OSError, UnreadableImage) as error:
                    print(f"  skipped {subdir}/{name}: {error}")
                    problems += 1
                except Exception as error:  # Cloudinary raises several types
                    print(f"  failed {subdir}/{name}: {type(error).__name__}")
                    problems += 1

            verb = "cleaned" if apply else "need cleaning"
            print(f"{table}: {len(names)} image(s), {affected} {verb}")
    finally:
        connection.close()

    if not apply:
        print("Nothing was changed. Run again with --apply to clean the images.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
