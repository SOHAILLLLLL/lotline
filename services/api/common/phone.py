"""Phone number normalization to E.164. MVP market is the US (NANP default)."""

import re

_DIGITS = re.compile(r"\D")


class InvalidPhoneNumber(ValueError):
    pass


def normalize_phone(raw: str) -> str:
    """Return the E.164 form (e.g. ``+13125550100``) or raise InvalidPhoneNumber.

    Rules: 10 digits -> US (+1); 11 digits starting with 1 -> US; a leading ``+`` keeps
    the given country code. Total digits must be 11-15.
    """
    text = raw.strip()
    digits = _DIGITS.sub("", text)
    if text.startswith("+"):
        candidate = digits
    elif len(digits) == 10:
        candidate = "1" + digits
    elif len(digits) == 11 and digits.startswith("1"):
        candidate = digits
    else:
        raise InvalidPhoneNumber("Enter a 10-digit US number or a number starting with +.")
    if not 11 <= len(candidate) <= 15 or candidate.startswith("0"):
        raise InvalidPhoneNumber("Phone number length is invalid.")
    return "+" + candidate
