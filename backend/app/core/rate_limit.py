from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from collections.abc import Callable

from fastapi import HTTPException, Request, status


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._events: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._events[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_requests:
                retry_after = max(1, int(bucket[0] + window_seconds - now) + 1)
                return False, retry_after

            bucket.append(now)

            # Prune stale keys periodically to bound memory usage
            if len(self._events) > 4096:
                stale = [
                    k for k, q in self._events.items() if not q or q[-1] <= cutoff
                ]
                for k in stale:
                    del self._events[k]

            return True, 0


rate_limiter = SlidingWindowRateLimiter()


def get_client_ip(request: Request) -> str:
    """Resolve client IP from direct socket connection (ignores spoofable X-Forwarded-For)."""
    return request.client.host if request.client and request.client.host else "unknown"


def enforce_rate_limit(
    key: str,
    max_requests: int,
    window_seconds: int,
    detail: str = "Too many requests. Please try again later.",
) -> None:
    allowed, retry_after = rate_limiter.check(key, max_requests, window_seconds)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=detail,
            headers={"Retry-After": str(retry_after)},
        )


def rate_limit_by_ip(
    scope: str, max_requests: int, window_seconds: int
) -> Callable[[Request], None]:
    def dependency(request: Request) -> None:
        ip = get_client_ip(request)
        enforce_rate_limit(
            key=f"{scope}:ip:{ip}",
            max_requests=max_requests,
            window_seconds=window_seconds,
        )

    return dependency
