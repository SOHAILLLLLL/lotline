"""Dock-worker PIN rules (FR-ADM-03). PINs are short, so device binding + lockout matter."""

import re
import secrets
from itertools import pairwise

# ASCII digits only, whole string (fullmatch: "$" would allow a trailing newline).
PIN_PATTERN = re.compile(r"[0-9]{4,6}")
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 5


class WeakPinError(ValueError):
    pass


def _is_sequential(pin: str) -> bool:
    steps = {int(b) - int(a) for a, b in pairwise(pin)}
    return steps in ({1}, {-1})


def validate_pin(pin: str) -> None:
    if not PIN_PATTERN.fullmatch(pin):
        raise WeakPinError("PIN must be 4 to 6 digits.")
    if len(set(pin)) == 1 or _is_sequential(pin):
        raise WeakPinError("PIN is too easy to guess. Avoid repeated or sequential digits.")


def generate_pin(length: int = 6) -> str:
    while True:
        pin = "".join(secrets.choice("0123456789") for _ in range(length))
        try:
            validate_pin(pin)
        except WeakPinError:
            continue
        return pin
