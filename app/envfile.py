"""Safe editing of gluetun.env.

The file holds the Surfshark WireGuard private key. This module only ever
looks at the SERVER_COUNTRIES line; every other byte is passed through
untouched and is never decoded, logged or returned.
"""

from __future__ import annotations

import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path

LINE_RE = re.compile(rb"^SERVER_COUNTRIES=([^\r\n]*)", re.MULTILINE)
SAFE_NAME_RE = re.compile(r"^[A-Za-z][A-Za-z .-]{0,63}$")
BACKUP_PREFIX = "gluetun.env."
KEEP_BACKUPS = 10


class EnvFileError(Exception):
    pass


def _find_line(data: bytes) -> re.Match[bytes]:
    matches = list(LINE_RE.finditer(data))
    if not matches:
        raise EnvFileError("SERVER_COUNTRIES line not found in gluetun.env; refusing to add it")
    if len(matches) > 1:
        raise EnvFileError("SERVER_COUNTRIES appears more than once in gluetun.env; refusing to edit")
    return matches[0]


def _unquote(raw: bytes) -> str:
    value = raw.strip().decode("utf-8", errors="replace")
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        value = value[1:-1]
    return value


def read_country(path: Path) -> str:
    return _unquote(_find_line(path.read_bytes()).group(1))


def render(data: bytes, country: str) -> bytes:
    """Return data with only the SERVER_COUNTRIES value replaced (quoted)."""
    if not SAFE_NAME_RE.match(country):
        raise EnvFileError("country name contains characters that are not allowed")
    m = _find_line(data)
    new_line = b'SERVER_COUNTRIES="' + country.encode("ascii") + b'"'
    return data[: m.start()] + new_line + data[m.end():]


def atomic_write(path: Path, data: bytes, mode: int, uid: int, gid: int) -> None:
    """Write via temp file in the same directory + rename, keeping mode/owner."""
    directory = path.parent
    fd, tmp = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=directory)
    try:
        with os.fdopen(fd, "wb") as fh:
            os.fchmod(fh.fileno(), mode)
            try:
                os.fchown(fh.fileno(), uid, gid)
            except PermissionError:
                st = os.fstat(fh.fileno())
                if (st.st_uid, st.st_gid) != (uid, gid):
                    raise EnvFileError("cannot keep file owner (running as wrong UID?)")
            fh.write(data)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except FileNotFoundError:
            pass
        raise
    dfd = os.open(directory, os.O_RDONLY)
    try:
        os.fsync(dfd)
    finally:
        os.close(dfd)


def write_country(path: Path, country: str) -> tuple[str, str]:
    """Set SERVER_COUNTRIES. Returns (old, new)."""
    data = path.read_bytes()
    st = path.stat()
    old = _unquote(_find_line(data).group(1))
    new_data = render(data, country)
    atomic_write(path, new_data, st.st_mode & 0o7777, st.st_uid, st.st_gid)
    return old, country


def backup(path: Path, backup_dir: Path, keep: int = KEEP_BACKUPS, now: datetime | None = None) -> Path:
    """Copy gluetun.env into backup_dir (mode 0600), keep the newest `keep`."""
    backup_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    now = now or datetime.now(timezone.utc)
    st = path.stat()
    dest = backup_dir / f"{BACKUP_PREFIX}{now.strftime('%Y%m%dT%H%M%S%fZ')}"
    atomic_write(dest, path.read_bytes(), 0o600, st.st_uid, st.st_gid)
    prune(backup_dir, keep)
    return dest


def list_backups(backup_dir: Path) -> list[Path]:
    if not backup_dir.exists():
        return []
    return sorted(p for p in backup_dir.iterdir() if p.name.startswith(BACKUP_PREFIX) and p.is_file())


def prune(backup_dir: Path, keep: int) -> None:
    for old in list_backups(backup_dir)[:-keep]:
        old.unlink()


def restore(backup_path: Path, path: Path) -> str:
    """Put a backup back in place, keeping the live file's mode/owner. Returns its country."""
    data = backup_path.read_bytes()
    country = _unquote(_find_line(data).group(1))
    st = path.stat()
    atomic_write(path, data, st.st_mode & 0o7777, st.st_uid, st.st_gid)
    return country


def country_of_backup(backup_path: Path) -> str:
    return _unquote(_find_line(backup_path.read_bytes()).group(1))
