"""UUIDv7 primary keys (time-sortable). Python 3.14 ships uuid.uuid7; we support 3.12+."""

import os
import time
import uuid

_RAND_B_MASK = (1 << 62) - 1


def uuid7() -> uuid.UUID:
    """Return an RFC 9562 version-7 UUID: 48-bit Unix ms timestamp + 74 random bits."""
    unix_ms = time.time_ns() // 1_000_000
    rand = int.from_bytes(os.urandom(10), "big")
    value = (unix_ms & ((1 << 48) - 1)) << 80
    value |= 0x7 << 76  # version
    value |= ((rand >> 62) & 0xFFF) << 64  # rand_a (12 bits)
    value |= 0b10 << 62  # RFC 4122/9562 variant
    value |= rand & _RAND_B_MASK  # rand_b (62 bits)
    return uuid.UUID(int=value)
