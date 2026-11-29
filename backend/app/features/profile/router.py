"""The signed-in user's own profile and profile photo.

Everything here is scoped to the session's user; there is no way to name
another account. Photos are validated and stored like request attachments
(``app.core.attachments``): checked by content, saved under random names in
``uploads/profile_photos`` (or Cloudinary) and streamed only to their owner.
"""

from __future__ import annotations

import mysql.connector
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse, Response
from mysql.connector import MySQLConnection

from app.core.attachments import (
    TABLE_MISSING_ERROR,
    build_attachment_response,
    delete_stored_file,
    read_validated_image,
    store_image_file,
)
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.schemas import ProfileResponse

from .photos import NOT_FOUND, PROFILE_PHOTOS_SUBDIR, photo_row

_NOT_READY = (
    "Profile photos are not available yet. Please contact the administrator."
)

router = APIRouter()


@router.get("/api/profile", response_model=ProfileResponse)
def get_profile(
    connection: MySQLConnection = Depends(get_db),
    current_user: dict[str, object] = Depends(get_current_user),
) -> ProfileResponse:
    cursor = connection.cursor(dictionary=True)
    cursor.execute(
        """
        SELECT resident_profiles.id AS profile_id,
               users.email, users.account_status, users.created_at AS member_since,
               resident_profiles.first_name, resident_profiles.middle_name,
               resident_profiles.last_name, resident_profiles.suffix,
               resident_profiles.date_of_birth, resident_profiles.place_of_birth,
               resident_profiles.sex, resident_profiles.civil_status,
               resident_profiles.nationality, resident_profiles.religion,
               resident_profiles.voter_status, resident_profiles.house_no,
               resident_profiles.street, resident_profiles.purok,
               resident_profiles.years_of_residency, resident_profiles.occupation,
               resident_profiles.employer, resident_profiles.contact_number,
               resident_profiles.address,
               resident_profiles.emergency_contact_name,
               resident_profiles.emergency_contact_relationship,
               resident_profiles.emergency_contact_number,
               resident_profiles.emergency_contact_address
        FROM resident_profiles
        JOIN users ON users.id = resident_profiles.user_id
        WHERE users.id = %s
        """,
        (current_user["id"],),
    )
    row = cursor.fetchone()
    cursor.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Profile was not found.")

    profile_id = row.pop("profile_id")
    return ProfileResponse(resident_code=f"RES-{profile_id:03d}", **row)


@router.get("/api/profile/photo", response_class=FileResponse)
def get_profile_photo(
    connection: MySQLConnection = Depends(get_db),
    current_user: dict[str, object] = Depends(get_current_user),
) -> Response:
    return build_attachment_response(
        photo_row(connection, current_user["id"]),
        subdir=PROFILE_PHOTOS_SUBDIR,
        not_found_detail=NOT_FOUND,
    )


@router.put("/api/profile/photo", status_code=status.HTTP_204_NO_CONTENT)
def save_profile_photo(
    photo: UploadFile = File(),
    connection: MySQLConnection = Depends(get_db),
    current_user: dict[str, object] = Depends(get_current_user),
) -> Response:
    """Add or replace the signed-in user's photo (JPG, PNG or WebP)."""
    image = read_validated_image(photo)
    previous = photo_row(connection, current_user["id"])
    stored_filename = store_image_file(image, PROFILE_PHOTOS_SUBDIR)

    cursor = connection.cursor()
    try:
        cursor.execute(
            """
            INSERT INTO profile_photos
              (user_id, original_filename, stored_filename, content_type)
            VALUES (%s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
              original_filename = VALUES(original_filename),
              stored_filename = VALUES(stored_filename),
              content_type = VALUES(content_type),
              uploaded_at = CURRENT_TIMESTAMP
            """,
            (
                current_user["id"],
                image.original_filename,
                stored_filename,
                image.content_type,
            ),
        )
        connection.commit()
    except mysql.connector.Error as error:
        connection.rollback()
        delete_stored_file(stored_filename, PROFILE_PHOTOS_SUBDIR)
        if error.errno == TABLE_MISSING_ERROR:
            raise HTTPException(status_code=503, detail=_NOT_READY) from error
        raise HTTPException(
            status_code=500, detail="Could not save your photo."
        ) from error
    finally:
        cursor.close()

    # Only after the commit, so a failed save keeps the old photo.
    if previous:
        delete_stored_file(str(previous["stored_filename"]), PROFILE_PHOTOS_SUBDIR)

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/api/profile/photo", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile_photo(
    connection: MySQLConnection = Depends(get_db),
    current_user: dict[str, object] = Depends(get_current_user),
) -> Response:
    previous = photo_row(connection, current_user["id"])
    if previous is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)

    cursor = connection.cursor()
    try:
        cursor.execute(
            "DELETE FROM profile_photos WHERE user_id = %s", (current_user["id"],)
        )
        connection.commit()
    finally:
        cursor.close()

    delete_stored_file(str(previous["stored_filename"]), PROFILE_PHOTOS_SUBDIR)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
