from __future__ import annotations

import threading
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import mysql.connector
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from .core.config import settings
from .core.database import create_connection
from .core.security_headers import SecurityHeadersMiddleware
from .features.activity_logs import router as activity_logs
from .features.auth import router as auth
from .features.document_requests import admin_router as admin_requests
from .features.document_requests import resident_router as resident_requests
from .features.live_updates import router as events
from .features.notifications import router as notifications
from .features.potholes import router as pothole_router
from .features.profile import router as profile
from .features.registrations import router as registrations
from .features.registrations.emails import start_registration_email_worker
from .features.reports import router as admin_reports
from .features.residents import router as residents
from .features.staff import router as staff
from .ml.detector import detector as pothole_detector


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    stop_registration_email_worker = start_registration_email_worker()
    # Load the model in the background so the API starts immediately and the
    # first resident's upload does not wait for it.
    threading.Thread(
        target=pothole_detector.warm_up, name="pothole-model-load", daemon=True
    ).start()
    try:
        yield
    finally:
        stop_registration_email_worker()


app = FastAPI(
    title="Barangay Portal API",
    version="1.0.0",
    lifespan=lifespan,
    # The documentation lists every endpoint, so it is off unless asked for.
    docs_url="/docs" if settings.enable_api_docs else None,
    redoc_url="/redoc" if settings.enable_api_docs else None,
    openapi_url="/openapi.json" if settings.enable_api_docs else None,
)


app.add_middleware(SecurityHeadersMiddleware)


app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Resident pothole reports and their administration (see app/features/potholes/).
app.include_router(pothole_router)


@app.get("/", include_in_schema=False, response_model=None)
def root() -> RedirectResponse | dict[str, str]:
    """Also the hosting health check: answers without touching the database."""
    if settings.enable_api_docs:
        return RedirectResponse(url="/docs")
    return {"status": "ok"}


@app.get("/api/health")
def health_check() -> dict[str, str]:
    try:
        connection = create_connection()
        connection.close()
    except mysql.connector.Error as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="MySQL is unavailable.",
        ) from error
    return {"status": "ok"}


# Registration order is the route matching order.
app.include_router(auth.router)
app.include_router(resident_requests.router)
app.include_router(admin_reports.router)
app.include_router(residents.router)
app.include_router(registrations.router)
app.include_router(admin_requests.router)
app.include_router(staff.router)
app.include_router(profile.router)
app.include_router(activity_logs.router)
app.include_router(notifications.router)
app.include_router(events.router)
