"""Generate a VAPID key pair for Web Push and print the Coolify env vars.

Usage: python -m app.vapidgen mailto:you@example.com
Keys are base64url (no "$"), printed to your terminal only, never written to disk.
"""

import base64
import sys

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

from .push import validate_vapid


def b64url(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def main(argv: list[str]) -> int:
    subject = argv[1] if len(argv) > 1 else input("VAPID subject (mailto:you@example.com): ").strip()
    if subject and not subject.startswith(("mailto:", "https://")):
        subject = "mailto:" + subject
    key = ec.generate_private_key(ec.SECP256R1())
    private = b64url(key.private_numbers().private_value.to_bytes(32, "big"))
    public = b64url(key.public_key().public_bytes(serialization.Encoding.X962,
                                                  serialization.PublicFormat.UncompressedPoint))
    problems = validate_vapid(public, private, subject)
    if problems:
        print("; ".join(problems), file=sys.stderr)
        return 1
    print(f"VS_VAPID_PUBLIC_KEY={public}")
    print(f"VS_VAPID_PRIVATE_KEY={private}")
    print(f"VS_VAPID_SUBJECT={subject}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
