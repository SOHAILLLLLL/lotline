"""GS1 element-string parser. Spec: docs/05-architecture/domain-rules.md#gs1-parsing."""

import re
from dataclasses import dataclass, field
from typing import Literal

FNC1 = "\x1d"
# Always use .fullmatch: Python's "$" also matches before a trailing newline.
_GS1_CHARSET = re.compile(r"[!\"%&'()*+,\-./0-9:;<=>?A-Z_a-z]+")
_DIGITS = re.compile(r"[0-9]+")
_SYMBOLOGY_ID = re.compile(r"^\][A-Za-z][0-9A-Za-z]")
_PAREN_ELEMENT = re.compile(r"\(([0-9]{2,4})\)([^(]*)")
_LEADING_DIGITS = re.compile(r"[0-9]{2,4}")

Kind = Literal["numeric", "charset"]


@dataclass(frozen=True)
class AiSpec:
    kind: Kind
    min_len: int
    max_len: int
    check_digit: bool = False

    @property
    def fixed(self) -> bool:
        return self.min_len == self.max_len


def _n(length: int, check_digit: bool = False) -> AiSpec:
    return AiSpec("numeric", length, length, check_digit)


AI_SPECS: dict[str, AiSpec] = {
    "00": _n(18),
    "01": _n(14, check_digit=True),
    "02": _n(14, check_digit=True),
    "10": AiSpec("charset", 1, 20),
    "11": _n(6),
    "13": _n(6),
    "15": _n(6),
    "17": _n(6),
    "21": AiSpec("charset", 1, 20),
    "37": AiSpec("numeric", 1, 8),
    "400": AiSpec("charset", 1, 30),
    "414": _n(13),
    **{f"310{d}": _n(6) for d in range(6)},
    **{f"320{d}": _n(6) for d in range(6)},
}

SUMMARY_FIELDS: dict[str, str] = {
    "00": "sscc",
    "01": "gtin",
    "10": "lot",
    "13": "pack_date",
    "15": "best_before",
    "17": "expiry",
    "21": "serial",
    "37": "count",
}


class Gs1Error(ValueError):
    def __init__(self, code: str, ai: str | None = None) -> None:
        super().__init__(f"{code} (AI {ai})" if ai else code)
        self.code = code
        self.ai = ai


@dataclass(frozen=True)
class Gs1Element:
    ai: str
    value: str


@dataclass(frozen=True)
class Gs1Result:
    elements: tuple[Gs1Element, ...]
    summary: dict[str, str | None] = field(default_factory=dict)


def gtin_check_digit_ok(digits: str) -> bool:
    body, check = digits[:-1], int(digits[-1])
    total = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
    return (10 - total % 10) % 10 == check


def _validate(ai: str, value: str) -> None:
    spec = AI_SPECS[ai]
    if not spec.min_len <= len(value) <= spec.max_len:
        raise Gs1Error("BAD_LENGTH", ai)
    if spec.kind == "numeric" and not _DIGITS.fullmatch(value):
        raise Gs1Error("NOT_NUMERIC", ai)
    if spec.kind == "charset" and not _GS1_CHARSET.fullmatch(value):
        raise Gs1Error("INVALID_CHARACTER", ai)
    if spec.check_digit and not gtin_check_digit_ok(value):
        raise Gs1Error("BAD_CHECK_DIGIT", ai)


def _parse_parenthesized(text: str) -> list[tuple[str, str]]:
    pairs: list[tuple[str, str]] = []
    position = 0
    for match in _PAREN_ELEMENT.finditer(text):
        if match.start() != position:
            raise Gs1Error("NOT_GS1")
        pairs.append((match.group(1), match.group(2)))
        position = match.end()
    if not pairs or position != len(text):
        raise Gs1Error("NOT_GS1")
    for ai, _ in pairs:
        if ai not in AI_SPECS:
            raise Gs1Error("UNSUPPORTED_AI", ai)
    return pairs


def _read_ai(text: str, position: int) -> str:
    for length in (2, 3, 4):
        candidate = text[position : position + length]
        if len(candidate) == length and candidate in AI_SPECS:
            return candidate
    unknown = _LEADING_DIGITS.match(text, position)
    if position == 0 or unknown is None:
        raise Gs1Error("NOT_GS1")
    raise Gs1Error("UNSUPPORTED_AI", unknown.group(0))


def _parse_raw(text: str) -> list[tuple[str, str]]:
    if not text or not text[0].isdigit():
        raise Gs1Error("NOT_GS1")
    pairs: list[tuple[str, str]] = []
    position = 0
    while position < len(text):
        if text[position] == FNC1:
            position += 1
            continue
        ai = _read_ai(text, position)
        position += len(ai)
        spec = AI_SPECS[ai]
        if spec.fixed:
            value = text[position : position + spec.max_len]
            position += len(value)
        else:
            end = text.find(FNC1, position)
            end = len(text) if end == -1 else end
            value = text[position:end]
            position = end
        pairs.append((ai, value))
    return pairs


def parse_gs1(raw: str) -> Gs1Result:
    """Parse a GS1 element string. Raises Gs1Error with a stable ``code``."""
    text = _SYMBOLOGY_ID.sub("", raw, count=1)
    if not text:
        raise Gs1Error("NOT_GS1")
    pairs = _parse_parenthesized(text) if text.startswith("(") else _parse_raw(text)

    seen: set[str] = set()
    for ai, value in pairs:
        if ai in seen:
            raise Gs1Error("DUPLICATE_AI", ai)
        seen.add(ai)
        _validate(ai, value)

    summary: dict[str, str | None] = dict.fromkeys(SUMMARY_FIELDS.values())
    for ai, value in pairs:
        if ai in SUMMARY_FIELDS:
            summary[SUMMARY_FIELDS[ai]] = value
    return Gs1Result(tuple(Gs1Element(ai, v) for ai, v in pairs), summary)
