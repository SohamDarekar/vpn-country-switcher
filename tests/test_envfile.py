from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

from app import envfile
from tests.conftest import DUMMY_KEY


def lines_except_country(data: bytes) -> list[bytes]:
    return [l for l in data.splitlines(keepends=True) if not l.startswith(b"SERVER_COUNTRIES=")]


def test_read_country(env_file: Path):
    assert envfile.read_country(env_file) == "Singapore"


def test_only_server_countries_changes(env_file: Path):
    before = env_file.read_bytes()
    old, new = envfile.write_country(env_file, "New Zealand")
    after = env_file.read_bytes()
    assert (old, new) == ("Singapore", "New Zealand")
    assert b'SERVER_COUNTRIES="New Zealand"\n' in after
    assert lines_except_country(before) == lines_except_country(after)
    # Exactly the replaced span differs, nothing else (byte-exact).
    assert after == before.replace(b'SERVER_COUNTRIES="Singapore"', b'SERVER_COUNTRIES="New Zealand"')
    assert DUMMY_KEY in after
    assert envfile.read_country(env_file) == "New Zealand"


def test_value_with_space_is_quoted_and_sourceable(env_file: Path):
    import subprocess

    envfile.write_country(env_file, "United States")
    out = subprocess.run(
        ["sh", "-c", f'set -a && . "{env_file}" && set +a && printf %s "$SERVER_COUNTRIES"'],
        capture_output=True, text=True, check=True,
    ).stdout
    assert out == "United States"


def test_mode_and_owner_kept(env_file: Path):
    env_file.chmod(0o600)
    st0 = env_file.stat()
    envfile.write_country(env_file, "Japan")
    st1 = env_file.stat()
    assert st1.st_mode & 0o7777 == 0o600
    assert (st1.st_uid, st1.st_gid) == (st0.st_uid, st0.st_gid)


def test_other_mode_kept(env_file: Path):
    env_file.chmod(0o640)
    envfile.write_country(env_file, "Japan")
    assert env_file.stat().st_mode & 0o7777 == 0o640


def test_atomic_replace_new_inode_and_no_temp_left(env_file: Path):
    ino = env_file.stat().st_ino
    envfile.write_country(env_file, "Japan")
    assert env_file.stat().st_ino != ino  # renamed into place, not rewritten in place
    assert [p.name for p in env_file.parent.iterdir()] == ["gluetun.env"]


def test_atomic_failure_leaves_original_and_no_temp(env_file: Path, monkeypatch):
    before = env_file.read_bytes()

    def boom(*a, **k):
        raise OSError("disk full")

    monkeypatch.setattr(os, "replace", boom)
    with pytest.raises(OSError):
        envfile.write_country(env_file, "Japan")
    assert env_file.read_bytes() == before
    assert [p.name for p in env_file.parent.iterdir()] == ["gluetun.env"]


def test_missing_line_refuses_and_does_not_add(env_file: Path):
    data = env_file.read_bytes().replace(b'SERVER_COUNTRIES="Singapore"\n', b"")
    env_file.write_bytes(data)
    with pytest.raises(envfile.EnvFileError, match="not found"):
        envfile.write_country(env_file, "Japan")
    assert env_file.read_bytes() == data


def test_commented_line_does_not_count(env_file: Path):
    data = env_file.read_bytes().replace(b'SERVER_COUNTRIES="Singapore"', b'#SERVER_COUNTRIES="Singapore"')
    env_file.write_bytes(data)
    with pytest.raises(envfile.EnvFileError, match="not found"):
        envfile.write_country(env_file, "Japan")


def test_duplicate_line_refuses(env_file: Path):
    env_file.write_bytes(env_file.read_bytes() + b'SERVER_COUNTRIES="Japan"\n')
    before = env_file.read_bytes()
    with pytest.raises(envfile.EnvFileError, match="more than once"):
        envfile.write_country(env_file, "Japan")
    assert env_file.read_bytes() == before


@pytest.mark.parametrize("bad", ['Japan"; rm -rf /', "$(id)", "`id`", "Japan\nX=1", "Ja\\pan", "", " Japan", "Japan'"])
def test_unsafe_names_rejected(env_file: Path, bad: str):
    before = env_file.read_bytes()
    with pytest.raises(envfile.EnvFileError):
        envfile.write_country(env_file, bad)
    assert env_file.read_bytes() == before


def test_crlf_and_no_trailing_newline(tmp_path: Path):
    p = tmp_path / "g.env"
    p.write_bytes(b"A=1\r\nSERVER_COUNTRIES=Singapore\r\nWIREGUARD_PRIVATE_KEY=x")
    p.chmod(0o600)
    envfile.write_country(p, "Hong Kong")
    assert p.read_bytes() == b'A=1\r\nSERVER_COUNTRIES="Hong Kong"\r\nWIREGUARD_PRIVATE_KEY=x'


def test_unquoted_and_single_quoted_read(tmp_path: Path):
    p = tmp_path / "g.env"
    p.write_bytes(b"SERVER_COUNTRIES=Japan\n")
    assert envfile.read_country(p) == "Japan"
    p.write_bytes(b"SERVER_COUNTRIES='New Zealand'\n")
    assert envfile.read_country(p) == "New Zealand"


def test_backup_mode_retention_and_restore(env_file: Path, tmp_path: Path):
    bdir = tmp_path / "backups"
    original = env_file.read_bytes()
    t0 = datetime(2026, 12, 9, tzinfo=timezone.utc)
    first = envfile.backup(env_file, bdir, now=t0)
    assert first.read_bytes() == original
    assert first.stat().st_mode & 0o7777 == 0o600
    assert bdir.stat().st_mode & 0o777 == 0o700
    for i in range(1, 15):
        envfile.backup(env_file, bdir, now=t0 + timedelta(seconds=i))
    backups = envfile.list_backups(bdir)
    assert len(backups) == 10
    assert first not in backups  # oldest pruned

    envfile.write_country(env_file, "Japan")
    env_file.chmod(0o600)
    country = envfile.restore(backups[-1], env_file)
    assert country == "Singapore"
    assert env_file.read_bytes() == original
    assert env_file.stat().st_mode & 0o7777 == 0o600
