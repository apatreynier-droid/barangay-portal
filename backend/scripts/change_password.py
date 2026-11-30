r"""Change the password of any account, for example the administrator's.

    cd backend
    .\.venv\Scripts\python.exe scripts\change_password.py

Asks for the email address and the new password (typed input is hidden). Every
device signed in to that account is signed out. Uses the database set in
backend/.env, or in the MYSQL_* environment variables.
"""

from __future__ import annotations

import getpass
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings  # noqa: E402
from app.core.database import create_connection  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.schemas import validate_new_password  # noqa: E402


def main() -> int:
    print(f"Database: {settings.mysql_database} on {settings.mysql_host}")
    email = input("Account email: ").strip().lower()
    password = getpass.getpass("New password: ")
    if password != getpass.getpass("Repeat the new password: "):
        print("The passwords do not match. Nothing was changed.")
        return 1
    try:
        validate_new_password(password)
    except ValueError as error:
        print(f"{error} Nothing was changed.")
        return 1

    connection = create_connection()
    cursor = connection.cursor()
    try:
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        if user is None:
            print("No account has that email. Nothing was changed.")
            return 1
        cursor.execute(
            "UPDATE users SET password_hash = %s WHERE id = %s",
            (hash_password(password), user[0]),
        )
        cursor.execute(
            """
            UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP()
            WHERE user_id = %s AND revoked_at IS NULL
            """,
            (user[0],),
        )
        connection.commit()
    finally:
        cursor.close()
        connection.close()

    print("Password changed. Signed-in devices were signed out.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
