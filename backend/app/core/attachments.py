"""Resident image attachments for document requests.

Storage:

* Files live in ``settings.upload_dir / request_attachments``, never served
  statically; downloads go through authenticated endpoints.
* ``request_attachments`` holds the metadata and generated ``stored_filename``
  (one image of each :data:`AttachmentKind` per request). Files are kept on disk rather than as BLOBs to keep
  the database and its backups small.

Security:

* The file type is detected from its magic bytes (JPEG, PNG, WebP only); the
  client's ``Content-Type`` header and filename are never trusted.
* The size is enforced while reading (``settings.request_attachment_max_bytes``).
* Stored files get a random ``<uuid4 hex>.<ext>`` name. The resident's
  original filename is kept only as sanitized display metadata.
* Location, date/time and camera details are removed from every image before it
  is stored (see :mod:`app.core.image_metadata`).
* Responses are sent with ``nosniff`` and a sandboxing CSP, and are never
  cached by shared caches.
"""

from __future__ import annotations

import logging
import os
import re
import unicodedata
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal, get_args
from urllib.parse import quote

import mysql.connector
from fastapi import HTTPException, UploadFile, status
from fastapi.responses import FileResponse, Response
from mysql.connector import MySQLConnection

from .config import settings
from .image_metadata import UnreadableImage, strip_metadata
from app.schemas import RequestAttachmentResponse

logger = logging.getLogger(__name__)

#: Sub-folder of ``settings.upload_dir`` that holds request attachments.
REQUEST_ATTACHMENTS_SUBDIR = "request_attachments"

#: The images a resident attaches to a document request.
AttachmentKind = Literal["purok_clearance", "valid_id"]
ATTACHMENT_KINDS: tuple[str, ...] = get_args(AttachmentKind)
PUROK_CLEARANCE: AttachmentKind = "purok_clearance"
VALID_ID: AttachmentKind = "valid_id"

#: MySQL error number raised when a table does not exist yet.
TABLE_MISSING_ERROR = 1146

#: Generated names only: 32 lowercase hex characters + an allowed extension.
STORED_FILENAME_PATTERN = re.compile(r"^[0-9a-f]{32}\.(?:jpg|png|webp)$")

MAX_ORIGINAL_FILENAME_LENGTH = 255


@dataclass(frozen=True)
class ValidatedImage:
    #: The image without hidden details: what gets stored.
    data: bytes
    content_type: str
    extension: str
    original_filename: str
    #: The bytes as uploaded, for reading the photo's GPS while handling the
    #: request. Never store these.
    uploaded_data: bytes = field(default=b"", repr=False)

    @property
    def size(self) -> int:
        return len(self.data)


def detect_image_type(data: bytes) -> tuple[str, str] | None:
    """Return ``(content_type, extension)`` from the file's magic bytes."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", ".png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp", ".webp"
    return None


def sanitize_original_filename(name: str | None, extension: str) -> str:
    """Keep a safe, display-only version of the resident's filename."""
    # Drop any client-side path ("C:\\fakepath\\x.jpg", "../../x.jpg").
    base = re.split(r"[\\/]", name or "")[-1]
    # Remove control/format characters and characters that break headers.
    base = "".join(
        character
        for character in unicodedata.normalize("NFC", base)
        if unicodedata.category(character)[0] != "C" and character not in '"<>'
    ).strip(" .")

    if not base:
        return f"attachment{extension}"

    if len(base) > MAX_ORIGINAL_FILENAME_LENGTH:
        stem, dot, suffix = base.rpartition(".")
        if dot and 0 < len(suffix) <= 10:
            keep = MAX_ORIGINAL_FILENAME_LENGTH - len(suffix) - 1
            base = f"{stem[:keep]}.{suffix}"
        else:
            base = base[:MAX_ORIGINAL_FILENAME_LENGTH]

    return base


def read_validated_image(
    upload: UploadFile, max_bytes: int | None = None
) -> ValidatedImage:
    """Read the upload (size-capped) and verify it is a JPEG, PNG or WebP.

    ``max_bytes`` defaults to the document-request attachment limit; other
    features (pothole report photos) pass their own limit.
    """
    if max_bytes is None:
        max_bytes = settings.request_attachment_max_bytes
    data = upload.file.read(max_bytes + 1)

    if not data:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The attached image is empty.",
        )

    if len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=(
                f"The image must be {max_bytes // (1024 * 1024)} MB or smaller."
            ),
        )

    detected = detect_image_type(data)
    if detected is None:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Please attach a JPG, PNG or WebP image.",
        )

    content_type, extension = detected
    try:
        cleaned = strip_metadata(data)
    except UnreadableImage as error:
        # Never fall back to storing the file with its hidden details.
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="This image could not be read. Please choose another photo.",
        ) from error

    return ValidatedImage(
        data=cleaned,
        content_type=content_type,
        extension=extension,
        original_filename=sanitize_original_filename(upload.filename, extension),
        uploaded_data=data,
    )


def upload_subdir(subdir: str) -> Path:
    """Return (and create) a persistent sub-folder of ``settings.upload_dir``."""
    directory = settings.upload_dir / subdir
    directory.mkdir(parents=True, exist_ok=True)
    return directory


def request_attachments_dir() -> Path:
    return upload_subdir(REQUEST_ATTACHMENTS_SUBDIR)


def store_image_file(
    image: ValidatedImage, subdir: str = REQUEST_ATTACHMENTS_SUBDIR
) -> str:
    """Write ``image.data`` under a fresh random name and return that name.

    No resizing or re-encoding. Uploads arrive here already without their hidden
    details (see :func:`read_validated_image`).
    """
    stored_filename = f"{uuid.uuid4().hex}{image.extension}"

    if settings.cloudinary_url:
        _cloudinary_upload(image, subdir, stored_filename)
        return stored_filename

    path = upload_subdir(subdir) / stored_filename

    # "xb": never overwrite an existing file.
    with open(path, "xb") as handle:
        handle.write(image.data)
        handle.flush()
        os.fsync(handle.fileno())

    return stored_filename


def _cloudinary_public_id(subdir: str, stored_filename: str) -> str:
    return f"barangay_portal/{subdir}/{stored_filename.rsplit('.', 1)[0]}"


def _cloudinary_upload(
    image: ValidatedImage, subdir: str, stored_filename: str
) -> None:
    """Store the image bytes as a *private* Cloudinary asset.

    Private assets have no public URL; they can only be fetched with a signed
    request made by this server, so access still goes through the API's
    authenticated endpoints.
    """
    import cloudinary.uploader  # imported lazily: only needed when enabled

    try:
        cloudinary.uploader.upload(
            image.data,
            public_id=_cloudinary_public_id(subdir, stored_filename),
            type="private",
            resource_type="image",
            overwrite=False,
        )
    except Exception as error:  # SDK raises several types
        logger.error("Cloudinary upload failed: %s", type(error).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The image could not be stored right now. Please try again.",
        ) from error


def read_stored_bytes(
    stored_filename: str, subdir: str = REQUEST_ATTACHMENTS_SUBDIR
) -> bytes | None:
    """Return a stored image's bytes, or ``None`` when it does not exist."""
    if not STORED_FILENAME_PATTERN.fullmatch(stored_filename or ""):
        return None

    if settings.cloudinary_url:
        import urllib.request

        import cloudinary.utils

        extension = stored_filename.rpartition(".")[2]
        public_id = _cloudinary_public_id(subdir, stored_filename)
        url = cloudinary.utils.private_download_url(
            public_id,
            extension,
            resource_type="image",
            type="private",
        )
        try:
            with urllib.request.urlopen(url, timeout=20) as response:
                return response.read()
        except OSError:
            return None

    path = resolve_stored_path(stored_filename, subdir)
    if path is None:
        return None
    try:
        return path.read_bytes()
    except OSError:
        return None


def resolve_stored_path(
    stored_filename: str, subdir: str = REQUEST_ATTACHMENTS_SUBDIR
) -> Path | None:
    """Map a stored name to its file, refusing anything but generated names."""
    if not STORED_FILENAME_PATTERN.fullmatch(stored_filename or ""):
        return None

    directory = upload_subdir(subdir).resolve()
    path = (directory / stored_filename).resolve()
    if path.parent != directory or not path.is_file():
        return None

    return path


def delete_stored_file(
    stored_filename: str | None, subdir: str = REQUEST_ATTACHMENTS_SUBDIR
) -> None:
    """Best-effort removal (used for rollbacks and deleted requests)."""
    if not stored_filename or not STORED_FILENAME_PATTERN.fullmatch(stored_filename):
        return

    if settings.cloudinary_url:
        try:
            import cloudinary.uploader

            cloudinary.uploader.destroy(
                _cloudinary_public_id(subdir, stored_filename),
                type="private",
                resource_type="image",
            )
        except Exception:
            logger.warning("Could not delete attachment file %s", stored_filename)
        return

    try:
        (upload_subdir(subdir) / stored_filename).unlink(missing_ok=True)
    except OSError:
        logger.warning("Could not delete attachment file %s", stored_filename)


def insert_attachment_row(
    cursor,
    *,
    request_id: int,
    image: ValidatedImage,
    stored_filename: str,
    uploaded_by: object,
    kind: AttachmentKind,
) -> None:
    cursor.execute(
        """
        INSERT INTO request_attachments
          (request_id, attachment_type, original_filename, stored_filename,
           content_type, file_size, uploaded_by)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (
            request_id,
            kind,
            image.original_filename,
            stored_filename,
            image.content_type,
            image.size,
            uploaded_by,
        ),
    )


def fetch_attachment_row(
    connection: MySQLConnection,
    request_id: int,
    owner_user_id: object | None = None,
    kind: AttachmentKind = PUROK_CLEARANCE,
) -> dict[str, object] | None:
    """Load one attachment of ``request_id``.

    With ``owner_user_id`` the request must also belong to that user, so a
    resident can only ever reach their own attachment.
    """
    query = """
        SELECT request_attachments.id, request_attachments.request_id,
               request_attachments.original_filename,
               request_attachments.stored_filename,
               request_attachments.content_type,
               request_attachments.file_size,
               request_attachments.uploaded_at
        FROM request_attachments
        JOIN requests ON requests.id = request_attachments.request_id
        WHERE request_attachments.request_id = %s
          AND request_attachments.attachment_type = %s
    """
    params: tuple[object, ...] = (request_id, kind)
    if owner_user_id is not None:
        query += " AND requests.user_id = %s"
        params += (owner_user_id,)

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(query, params)
        return cursor.fetchone()
    except mysql.connector.Error as error:
        # Before migration 011 is applied the table does not exist; requests
        # must keep working, they simply have no attachment yet.
        if error.errno == TABLE_MISSING_ERROR:
            logger.warning(
                "request_attachments table is missing; run "
                "scripts/apply_request_attachments_migration.py"
            )
            return None
        raise
    finally:
        cursor.close()


def load_attachment_meta(
    connection: MySQLConnection,
    request_id: int,
    kind: AttachmentKind = PUROK_CLEARANCE,
) -> RequestAttachmentResponse | None:
    row = fetch_attachment_row(connection, request_id, kind=kind)
    if row is None:
        return None

    return RequestAttachmentResponse(
        id=row["id"],
        original_filename=row["original_filename"],
        content_type=row["content_type"],
        file_size=row["file_size"],
        uploaded_at=row["uploaded_at"],
    )


def _content_disposition(filename: str, *, download: bool) -> str:
    ascii_fallback = (
        filename.encode("ascii", "replace").decode("ascii").replace("?", "_")
    ).replace("\\", "_")
    disposition = "attachment" if download else "inline"
    return (
        f'{disposition}; filename="{ascii_fallback}"; '
        f"filename*=UTF-8''{quote(filename)}"
    )


def build_attachment_response(
    row: dict[str, object] | None,
    *,
    download: bool = False,
    subdir: str = REQUEST_ATTACHMENTS_SUBDIR,
    not_found_detail: str = "Attachment was not found.",
) -> Response:
    """Stream a stored image, or 404 when the row or file is missing.

    ``row`` needs ``stored_filename``, ``content_type`` and
    ``original_filename``.
    """
    path = None
    data = None
    if row:
        if settings.cloudinary_url:
            data = read_stored_bytes(str(row["stored_filename"]), subdir)
        else:
            path = resolve_stored_path(str(row["stored_filename"]), subdir)

    if row is None or (path is None and data is None):
        if row is not None:
            logger.error(
                "Stored image %s is missing (%s)",
                row["stored_filename"],
                subdir,
            )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=not_found_detail,
        )

    headers = {
        "Content-Disposition": _content_disposition(
            str(row["original_filename"]), download=download
        ),
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "private, no-store",
    }
    if data is not None:
        return Response(
            content=data, media_type=str(row["content_type"]), headers=headers
        )
    return FileResponse(
        path, media_type=str(row["content_type"]), headers=headers
    )
