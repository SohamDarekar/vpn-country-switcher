"""App login: one password (argon2 hash), signed session cookie, login rate limit."""

from __future__ import annotations

import hashlib
import time
from collections import defaultdict, deque

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

COOKIE_NAME = "vs_session"

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    if not password_hash or not password:
        return False
    try:
        return _hasher.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


class Sessions:
    """Stateless signed tokens. Changing the password hash or secret logs everyone out."""

    def __init__(self, secret: str, password_hash: str, max_age_days: int):
        self.max_age = max_age_days * 86400
        self.fingerprint = hashlib.sha256(password_hash.encode()).hexdigest()[:16]
        self.ser = URLSafeTimedSerializer(secret, salt="vpn-switcher-session")

    def issue(self) -> str:
        return self.ser.dumps({"v": 1, "fp": self.fingerprint})

    def valid(self, token: str | None) -> bool:
        if not token:
            return False
        try:
            data = self.ser.loads(token, max_age=self.max_age)
        except (BadSignature, SignatureExpired):
            return False
        return isinstance(data, dict) and data.get("fp") == self.fingerprint


class RateLimiter:
    """Failed-login limiter: per client and global, sliding window."""

    def __init__(self, per_client: int = 5, global_limit: int = 20, window: float = 900.0, clock=time.monotonic):
        self.per_client, self.global_limit, self.window, self.clock = per_client, global_limit, window, clock
        self._fails: dict[str, deque[float]] = defaultdict(deque)
        self._global: deque[float] = deque()

    def _trim(self, q: deque[float]) -> None:
        cutoff = self.clock() - self.window
        while q and q[0] < cutoff:
            q.popleft()

    def blocked(self, client: str) -> bool:
        q = self._fails[client]
        self._trim(q)
        self._trim(self._global)
        return len(q) >= self.per_client or len(self._global) >= self.global_limit

    def retry_after(self, client: str) -> int:
        times = [t for t in (self._fails[client][0] if self._fails[client] else None,
                             self._global[0] if len(self._global) >= self.global_limit else None) if t]
        if not times:
            return 0
        return max(1, int(min(times) + self.window - self.clock()))

    def fail(self, client: str) -> None:
        now = self.clock()
        self._fails[client].append(now)
        self._global.append(now)

    def success(self, client: str) -> None:
        self._fails.pop(client, None)
