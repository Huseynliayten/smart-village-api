import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request, status


class SlidingWindowLimiter:
    def __init__(self, max_requests: int = 25, window_sec: int = 10):
        self.max_requests = max_requests
        self.window_sec = window_sec
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, request: Request) -> None:
        key = request.client.host if request.client else "local"
        now = time.monotonic()
        q = self._hits[key]
        while q and now - q[0] > self.window_sec:
            q.popleft()
        if len(q) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded",
                headers={"Retry-After": str(self.window_sec)},
            )
        q.append(now)


class IdempotencyStore:
    def __init__(self, ttl_sec: int = 300):
        self.ttl_sec = ttl_sec
        self._items: dict[str, tuple[float, dict]] = {}

    def get(self, key: str | None) -> dict | None:
        if not key:
            return None
        entry = self._items.get(key)
        if not entry:
            return None
        ts, payload = entry
        if time.monotonic() - ts > self.ttl_sec:
            del self._items[key]
            return None
        return payload

    def set(self, key: str | None, payload: dict) -> None:
        if key:
            self._items[key] = (time.monotonic(), payload)
