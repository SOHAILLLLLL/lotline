import uuid

import pytest

from accounts.pins import WeakPinError, generate_pin, validate_pin
from common.ids import uuid7
from common.phone import InvalidPhoneNumber, normalize_phone


def test_uuid7_version_variant_and_ordering() -> None:
    first, second = uuid7(), uuid7()
    assert first.version == 7
    assert first.variant == uuid.RFC_4122
    assert first.int >> 80 <= second.int >> 80  # timestamp prefix never goes backwards
    assert first != second


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("(312) 555-0100", "+13125550100"),
        ("312.555.0100", "+13125550100"),
        ("1 312 555 0100", "+13125550100"),
        ("+52 55 1234 5678", "+525512345678"),
    ],
)
def test_normalize_phone(raw: str, expected: str) -> None:
    assert normalize_phone(raw) == expected


@pytest.mark.parametrize("raw", ["555-0100", "", "2 312 555 0100", "+0123456789012"])
def test_normalize_phone_rejects(raw: str) -> None:
    with pytest.raises(InvalidPhoneNumber):
        normalize_phone(raw)


@pytest.mark.parametrize(
    "pin",
    [
        "123",
        "1234567",
        "12a4",
        "0000",
        "1234",
        "9876",
        "111111",
        "4071\n",
        "\u0664\u0660\u0667\u0661",
    ],
)
def test_weak_or_malformed_pins_rejected(pin: str) -> None:
    with pytest.raises(WeakPinError):
        validate_pin(pin)


@pytest.mark.parametrize("pin", ["4071", "839201", "13579"])
def test_valid_pins(pin: str) -> None:
    validate_pin(pin)


def test_generated_pins_are_valid() -> None:
    for _ in range(200):
        validate_pin(generate_pin())
