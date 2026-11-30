"""In-memory rate limiting for authentication endpoints.

- State is kept in process memory (lock-guarded dicts), which is intentional
  for the single-server deployment; no Redis is required.
- ``LoginRateLimiter`` counts consecutive failed logins per IP + account (and,
  with a higher limit, per account) in a sliding window. Reaching ``max_failed_attempts`` blocks the key for
  ``block_duration_seconds``; a successful login clears the counter.
- ``IPRateLimiter`` caps requests per key (client IP or email address) in a
  sliding window, against flooding and mail spam.
- All limits come from ``app.config.settings`` (see ``.env.example``).
"""

from __future__ import annotations

import ipaddress
import threading
import time
from collections import deque
from dataclasses import dataclass, field, replace
from typing import Deque, Dict

from fastapi import Request

from .config import settings


@dataclass(frozen=True)
class RateLimitConfig:
    """All rate-limit values in a single place, sourced from settings."""

    # -- Failed-login (consecutive attempts) limiter -----------------------
    max_failed_attempts: int = settings.login_max_failed_attempts
    failure_window_seconds: int = settings.login_failure_window_seconds
    block_duration_seconds: int = settings.login_block_duration_seconds
    # -- Per-IP request limiter (flood / brute-force protection) -----------
    ip_max_requests: int = settings.login_ip_max_requests
    ip_window_seconds: int = settings.login_ip_window_seconds


@dataclass
class _AttemptState:
    failures: Deque[float] = field(default_factory=deque)
    blocked_until: float = 0.0


class _InMemoryLimiter:
    """Shared plumbing for the in-memory limiters (thread-safe)."""

    _CLEANUP_INTERVAL_SECONDS = 60.0

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._entries: Dict[str, _AttemptState] = {}
        self._next_cleanup = time.monotonic() + self._CLEANUP_INTERVAL_SECONDS

    def _maybe_cleanup(self, now: float) -> None:
        """Drop stale entries so the store cannot grow without bound."""
        if now < self._next_cleanup:
            return
        self._next_cleanup = now + self._CLEANUP_INTERVAL_SECONDS
        for key in [
            key for key, state in self._entries.items() if self._is_stale(state, now)
        ]:
            del self._entries[key]

    def _is_stale(self, state: _AttemptState, now: float) -> bool:
        raise NotImplementedError


class LoginRateLimiter(_InMemoryLimiter):
    """Tracks consecutive failed login attempts per key (IP + account)."""

    def __init__(self, config: RateLimitConfig) -> None:
        super().__init__()
        self._config = config

    def remaining_block(self, key: str) -> float:
        """Seconds left in an active block for ``key``, or ``0.0`` if free."""
        now = time.monotonic()
        with self._lock:
            self._maybe_cleanup(now)
            state = self._entries.get(key)
            if state is None:
                return 0.0
            self._forget_old_failures(state, now)
            return max(0.0, state.blocked_until - now)

    def record_failure(self, key: str) -> float:
        """Register a failed attempt.

        Returns the seconds ``key`` is blocked for after this failure
        (``0.0`` when the failure does not trigger a block).
        """
        now = time.monotonic()
        with self._lock:
            self._maybe_cleanup(now)
            state = self._entries.setdefault(key, _AttemptState())
            self._forget_old_failures(state, now)
            state.failures.append(now)
            if len(state.failures) >= self._config.max_failed_attempts:
                state.blocked_until = now + self._config.block_duration_seconds
                state.failures.clear()
                return self._config.block_duration_seconds
            return 0.0

    def record_success(self, key: str) -> None:
        """Clear the failed-attempt counter after a successful login."""
        with self._lock:
            self._entries.pop(key, None)

    def _forget_old_failures(self, state: _AttemptState, now: float) -> None:
        window = self._config.failure_window_seconds
        while state.failures and now - state.failures[0] > window:
            state.failures.popleft()

    def _is_stale(self, state: _AttemptState, now: float) -> bool:
        window = self._config.failure_window_seconds
        no_recent_failures = not state.failures or now - state.failures[-1] > window
        return state.blocked_until <= now and no_recent_failures



class IPRateLimiter(_InMemoryLimiter):
    """Sliding-window request cap per key (client IP or email address).

    The limits default to the login flood-protection values from
    ``RateLimitConfig``; other flows (e.g. password reset) may pass their own
    ``max_requests``/``window_seconds`` without touching the login limits.
    """

    def __init__(
        self,
        config: RateLimitConfig,
        *,
        max_requests: int | None = None,
        window_seconds: float | None = None,
    ) -> None:
        super().__init__()
        self._config = config
        self._max_requests = (
            config.ip_max_requests if max_requests is None else max_requests
        )
        self._window_seconds = (
            config.ip_window_seconds if window_seconds is None else window_seconds
        )

    def hit(self, key: str) -> float:
        """Register one request from ``key``.

        Returns ``0.0`` when the request is allowed, otherwise the number
        of seconds the client must wait before retrying.
        """
        now = time.monotonic()
        window = self._window_seconds
        with self._lock:
            self._maybe_cleanup(now)
            state = self._entries.setdefault(key, _AttemptState())
            while state.failures and now - state.failures[0] > window:
                state.failures.popleft()
            if len(state.failures) >= self._max_requests:
                # Retry once the oldest request in the window expires.
                return max(0.5, window - (now - state.failures[0]))
            state.failures.append(now)
            return 0.0

    def _is_stale(self, state: _AttemptState, now: float) -> bool:
        window = self._window_seconds
        return not state.failures or now - state.failures[-1] > window


def get_client_ip(request: Request) -> str:
    """The visitor's address, which cannot be faked with a request header.

    ``X-Forwarded-For`` is a list that each proxy appends to, so only the
    entries added by our own proxies (the rightmost ones) can be believed;
    anything further left was sent by the visitor. With
    ``TRUSTED_PROXY_HOPS = N`` the Nth entry from the right is used. Without it,
    the header is read only when the connection comes from this computer (the
    Vite dev server or a local Nginx/Caddy). Otherwise the connection's own
    address is used.
    """
    peer = request.client.host if request.client else ""
    hops = settings.trusted_proxy_hops or (1 if _is_loopback(peer) else 0)
    if hops > 0:
        chain = [
            entry.strip()
            for header in request.headers.getlist("x-forwarded-for")
            for entry in header.split(",")
            if entry.strip()
        ]
        if len(chain) >= hops:
            return chain[-hops]
    return peer or "unknown"


def _is_loopback(host: str) -> bool:
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


# Shared single instances so all login traffic is tracked in one place.
_rate_limit_config = RateLimitConfig()
login_attempt_limiter = LoginRateLimiter(_rate_limit_config)
login_ip_limiter = IPRateLimiter(_rate_limit_config)
# Failed sign-ins per account from any address, so that switching addresses does
# not allow unlimited password guessing.
login_account_limiter = LoginRateLimiter(
    replace(
        _rate_limit_config,
        max_failed_attempts=settings.login_account_max_failed_attempts,
    )
)

# Registration and password-reset limiters have their own budgets, so this
# traffic never consumes the login quota (or vice versa).
# - ``registration_ip_limiter``       -> registrations per client IP
# - ``password_reset_ip_limiter``     -> reset emails per client IP
# - ``password_reset_email_limiter``  -> reset emails per target address
# - ``password_reset_submit_limiter`` -> reset submissions per client IP
registration_ip_limiter = IPRateLimiter(
    _rate_limit_config,
    max_requests=settings.registration_ip_max_requests,
    window_seconds=settings.registration_ip_window_seconds,
)
password_reset_ip_limiter = IPRateLimiter(
    _rate_limit_config,
    max_requests=settings.password_reset_ip_max_requests,
    window_seconds=settings.password_reset_ip_window_seconds,
)
password_reset_email_limiter = IPRateLimiter(
    _rate_limit_config,
    max_requests=settings.password_reset_email_max_requests,
    window_seconds=settings.password_reset_email_window_seconds,
)
password_reset_submit_limiter = IPRateLimiter(
    _rate_limit_config,
    max_requests=settings.password_reset_submit_max_requests,
    window_seconds=settings.password_reset_submit_window_seconds,
)
# Each pothole report runs the detection model, so cap them per resident.
pothole_report_limiter = IPRateLimiter(
    _rate_limit_config,
    max_requests=settings.pothole_report_max_per_hour,
    window_seconds=3600,
)
