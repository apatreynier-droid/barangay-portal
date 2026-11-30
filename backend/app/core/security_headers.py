"""Browser security headers added to every API response."""

from __future__ import annotations

from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

#: A route that sets one of these itself keeps its own value.
SECURITY_HEADERS = {
    # Never guess a file's type from its content.
    "X-Content-Type-Options": "nosniff",
    # Never show an API response inside another site's frame.
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    # Browsers ignore this over plain HTTP; over HTTPS they stay on HTTPS.
    "Strict-Transport-Security": "max-age=31536000",
    # API answers hold personal data: do not keep copies of them.
    "Cache-Control": "no-store",
}


class SecurityHeadersMiddleware:
    """Plain ASGI middleware, so streamed responses are not buffered."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                for name, value in SECURITY_HEADERS.items():
                    headers.setdefault(name, value)
            await send(message)

        await self.app(scope, receive, send_with_headers)
