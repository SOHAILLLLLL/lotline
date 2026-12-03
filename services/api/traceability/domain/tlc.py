"""TLC normalization. Spec: docs/05-architecture/domain-rules.md#tlc-normalization."""

import re
import unicodedata

MAX_TLC_LENGTH = 100

_WHITESPACE = re.compile("[\t\n\v\f\r \u00a0]")  # spec step 2
_CONTROL = re.compile(r"[\x00-\x1f\x7f]")
_SPACES = re.compile(r" {2,}")
_ASCII_LOWER = str.maketrans("abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
_LOT_AI_PREFIX = "(10)"


class TlcError(ValueError):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def normalize_tlc(raw: str) -> str:
    """Return the normalized TLC used for matching. Raises TlcError on invalid input."""
    value = unicodedata.normalize("NFC", raw)
    value = _WHITESPACE.sub(" ", value)
    value = _CONTROL.sub("", value)
    value = value.strip(" ")
    if value.startswith(_LOT_AI_PREFIX):
        value = value[len(_LOT_AI_PREFIX) :].strip(" ")
    value = _SPACES.sub(" ", value)
    value = value.translate(_ASCII_LOWER)
    if not value:
        raise TlcError("EMPTY_TLC")
    if len(value) > MAX_TLC_LENGTH:
        raise TlcError("TLC_TOO_LONG")
    return value
