"""Print a base64-encoded argon2 hash for VS_PASSWORD_HASH_B64.

Usage: python -m app.hashpw   (prompts, nothing echoed or stored)
"""

import base64
import getpass
import sys

from .auth import hash_password


def main() -> int:
    pw = getpass.getpass("New app password: ")
    if len(pw) < 12:
        print("Use at least 12 characters.", file=sys.stderr)
        return 1
    if getpass.getpass("Repeat: ") != pw:
        print("Passwords do not match.", file=sys.stderr)
        return 1
    print(base64.b64encode(hash_password(pw).encode()).decode())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
