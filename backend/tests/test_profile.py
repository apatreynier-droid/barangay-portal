r"""End-to-end checks for the signed-in resident's profile and profile photo.

Run from the backend directory (needs MySQL and migration 018):

    .\.venv\Scripts\python.exe tests\test_profile.py

Starts the API on its own port, creates two probe residents and removes them,
their photos and the rows the run created afterwards.
"""

from __future__ import annotations

import os
import sys
import threading
import time
import uuid
from pathlib import Path

PORT = 8765
# Must be set before test_request_attachments is imported (it reads it once).
os.environ["TEST_API_BASE_URL"] = f"http://127.0.0.1:{PORT}"
os.environ["REGISTRATION_EMAIL_WORKER_INTERVAL_SECONDS"] = "0"

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, str(Path(__file__).resolve().parent))

import uvicorn  # noqa: E402

import test_request_attachments as base  # noqa: E402  (shared HTTP/DB helpers)
from app.core.attachments import upload_subdir  # noqa: E402
from app.mail import service as email_service  # noqa: E402
from app.main import app  # noqa: E402

base.BASE_URL = f"http://127.0.0.1:{PORT}"
check = base.check


def upload(token: str | None, content: bytes) -> int:
    boundary = uuid.uuid4().hex
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; "
        'name="photo"; filename="me.png"\r\nContent-Type: image/png\r\n\r\n'
    ).encode() + content + f"\r\n--{boundary}--\r\n".encode()
    status, _, _ = base.http(
        "/api/profile/photo",
        method="PUT",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        token=token,
        base_url=base.BASE_URL,
    )
    return status


def call(path: str, token: str | None, method: str = "GET") -> tuple[int, bytes]:
    status, _, body = base.http(path, method=method, token=token, base_url=base.BASE_URL)
    return status, body


def photos() -> set[str]:
    return {path.name for path in upload_subdir("profile_photos").iterdir()}


def run_checks() -> None:
    status, auth = base.login(base.ADMIN_EMAIL, base.ADMIN_PASSWORD)
    check(status == 200, "administrator signs in")
    admin = auth["access_token"]
    token_a = base.create_resident(admin, base.RESIDENT_A_EMAIL, "Probe A")
    token_b = base.create_resident(admin, base.RESIDENT_B_EMAIL, "Probe B")
    if not token_a or not token_b:
        return

    status, profile = base.request_json("/api/profile", token=token_a)
    check(
        status == 200 and profile["email"] == base.RESIDENT_A_EMAIL
        and profile["date_of_birth"] == "1990-01-15",
        "a resident reads their own profile",
    )
    check("password_hash" not in (profile or {}), "no password data is returned")
    check(call("/api/profile", None)[0] == 401, "signing in is required")
    check(call("/api/profile/photo", token_a)[0] == 404, "there is no photo at first")

    before = photos()
    first, second = base.make_png(), base.make_png(40, 40)
    check(upload(token_a, first) == 204, "a photo is added")
    check(call("/api/profile/photo", token_a) == (200, first), "and served back unchanged")
    check(call("/api/profile/photo", token_b)[0] == 404, "another resident does not get it")
    check(call("/api/profile/photo", None)[0] == 401, "nor does a visitor")
    check(upload(token_a, second) == 204, "the photo is replaced")
    check(call("/api/profile/photo", token_a) == (200, second), "the new one is served")
    _, residents = base.request_json("/api/admin/residents", token=admin)
    mine = next(r for r in residents if r["email"] == base.RESIDENT_A_EMAIL)
    path = f"/api/admin/residents/{mine['id']}/photo"
    check(bool(mine["photo_version"]), "the admin resident list marks the photo")
    check(call(path, admin) == (200, second), "an administrator sees the photo")
    check(call(path, token_b)[0] == 403, "a resident cannot use the admin photo route")
    check(call(path, None)[0] == 401, "nor can a visitor")
    check(len(photos() - before) == 1, "the old file is deleted")
    check(upload(token_a, b"not an image") == 415, "a non-image is refused")
    check(call("/api/profile/photo", token_a) == (200, second), "the photo is kept")
    check(call("/api/profile/photo", token_a, "DELETE")[0] == 204, "the photo is removed")
    check(call("/api/profile/photo", token_a)[0] == 404, "it is gone")
    check(photos() == before, "no probe photo is left on disk")


def main() -> None:
    print("Resident profile checks")
    email_service.send_email = lambda *args, **kwargs: None  # type: ignore[assignment]
    log_watermark = base.table_watermark("activity_logs")
    notification_watermark = base.table_watermark("notifications")
    base.remove_probe_accounts()  # leftovers from an interrupted earlier run
    server = uvicorn.Server(
        uvicorn.Config(app, host="127.0.0.1", port=PORT, log_level="critical")
    )
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    while not server.started:
        time.sleep(0.05)

    try:
        run_checks()
    finally:
        server.should_exit = True
        thread.join(timeout=10)
        base.remove_probe_accounts()
        base.remove_run_rows(log_watermark, notification_watermark)

    if base.failures:
        print(f"\n{len(base.failures)} check(s) FAILED.")
        sys.exit(1)
    print("\nAll profile checks passed.")


if __name__ == "__main__":
    main()
