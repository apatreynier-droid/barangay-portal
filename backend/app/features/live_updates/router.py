"""Live updates: tells a signed-in browser when its data has changed.

``GET /api/events`` is a Server-Sent Events stream. It sends only a short
"state" value; when that value changes, the browser reloads what it is showing
through the normal endpoints, which keep enforcing their own permissions.

The database is checked every few seconds, so a change is picked up no matter
which process (or script) made it. Each open stream holds one database
connection and ends after a few minutes; the browser then reconnects, which also
re-checks the sign-in.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import AsyncIterator

import mysql.connector
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials
from mysql.connector import MySQLConnection

from app.core.attachments import TABLE_MISSING_ERROR
from app.core.database import create_connection
from app.core.dependencies import ADMIN_PORTAL_ROLES, bearer_scheme, get_current_user

router = APIRouter()
logger = logging.getLogger(__name__)

#: How often the database is checked for changes.
CHECK_INTERVAL_SECONDS = 2.0
#: A comment line is sent when nothing changed, so proxies keep the stream open.
HEARTBEAT_SECONDS = 15.0
#: The stream ends after this long and the browser opens a new one.
STREAM_LIFETIME_SECONDS = 300.0


def authenticate_stream(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, object]:
    """Same sign-in check as other endpoints, without keeping its connection."""
    try:
        connection = create_connection()
    except mysql.connector.Error as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        ) from error

    try:
        return get_current_user(credentials, connection)
    finally:
        connection.close()


def read_state(connection: MySQLConnection, user: dict[str, object]) -> str | None:
    """A value that changes with the user's data; ``None`` once signed out.

    Everyone is tracked by their notifications (new, read or removed). Admin
    Portal accounts also follow the activity log, because an action by one
    administrator does not notify the others.
    """
    cursor = connection.cursor()
    try:
        cursor.execute(
            """
            SELECT 1
            FROM auth_sessions
            JOIN users ON users.id = auth_sessions.user_id
            WHERE auth_sessions.id = %s
              AND auth_sessions.revoked_at IS NULL
              AND auth_sessions.expires_at > UTC_TIMESTAMP()
              AND users.account_status = 'active'
            """,
            (user["session_id"],),
        )
        if cursor.fetchone() is None:
            return None

        cursor.execute(
            """
            SELECT COUNT(*), COALESCE(MAX(id), 0), COALESCE(SUM(is_read = 0), 0)
            FROM notifications
            WHERE user_id = %s
            """,
            (user["id"],),
        )
        values = list(cursor.fetchone())

        if user["role"] in ADMIN_PORTAL_ROLES:
            cursor.execute("SELECT COALESCE(MAX(id), 0) FROM activity_logs")
            values.extend(cursor.fetchone())
            # Residents' photo changes are not in the activity log.
            try:
                cursor.execute(
                    "SELECT COUNT(*), COALESCE(MAX(uploaded_at), 0) FROM profile_photos"
                )
                values.extend(cursor.fetchone())
            except mysql.connector.Error as error:
                if error.errno != TABLE_MISSING_ERROR:  # before migration 018
                    raise
    finally:
        cursor.close()
        # Ends the transaction, so the next check sees newly committed rows.
        connection.commit()

    return ":".join(str(value) for value in values)


async def stream_changes(user: dict[str, object]) -> AsyncIterator[str]:
    connection = None
    try:
        connection = await run_in_threadpool(create_connection)
        started = last_sent = time.monotonic()
        previous = None
        while time.monotonic() - started < STREAM_LIFETIME_SECONDS:
            state = await run_in_threadpool(read_state, connection, user)
            if state is None:
                return
            if state != previous:
                previous = state
                last_sent = time.monotonic()
                yield f"data: {state}\n\n"
            elif time.monotonic() - last_sent >= HEARTBEAT_SECONDS:
                last_sent = time.monotonic()
                yield ": keep-alive\n\n"
            await asyncio.sleep(CHECK_INTERVAL_SECONDS)
    except mysql.connector.Error:
        # The browser reconnects, waiting longer each time it fails.
        logger.exception("Live update stream stopped by a database error.")
    finally:
        if connection is not None:
            connection.close()


@router.get("/api/events", response_class=StreamingResponse)
def live_events(
    current_user: dict[str, object] = Depends(authenticate_stream),
) -> StreamingResponse:
    return StreamingResponse(
        stream_changes(current_user),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
