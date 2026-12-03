"""M0-11 / Law B-3: shared TLC + GS1 vectors (same files the TypeScript package runs)."""

import json
from pathlib import Path
from typing import Any

import pytest
from hypothesis import given
from hypothesis import strategies as st

from traceability.domain.gs1 import Gs1Error, gtin_check_digit_ok, parse_gs1
from traceability.domain.tlc import TlcError, normalize_tlc

VECTORS = Path(__file__).resolve().parents[3] / "packages" / "contracts" / "test-vectors"


def _cases(name: str) -> list[dict[str, Any]]:
    data = json.loads((VECTORS / name).read_text(encoding="utf-8"))
    cases: list[dict[str, Any]] = data["cases"]
    return cases


@pytest.mark.parametrize("case", _cases("tlc.json"), ids=lambda c: c["name"])
def test_tlc_vectors(case: dict[str, Any]) -> None:
    expected = case["expected"]
    if "error" in expected:
        with pytest.raises(TlcError) as info:
            normalize_tlc(case["input"])
        assert info.value.code == expected["error"]
    else:
        assert normalize_tlc(case["input"]) == expected["normalized"]


@pytest.mark.parametrize("case", _cases("gs1.json"), ids=lambda c: c["name"])
def test_gs1_vectors(case: dict[str, Any]) -> None:
    expected = case["expected"]
    if "error" in expected:
        with pytest.raises(Gs1Error) as info:
            parse_gs1(case["input"])
        assert (info.value.code, info.value.ai) == (expected["error"], expected["ai"])
        return
    result = parse_gs1(case["input"])
    actual = {
        "elements": [{"ai": e.ai, "value": e.value} for e in result.elements],
        **result.summary,
    }
    assert actual == expected


tlc_text = st.text(alphabet=st.characters(codec="utf-8"), max_size=120)


@given(tlc_text)
def test_normalize_is_idempotent(raw: str) -> None:
    try:
        once = normalize_tlc(raw)
    except TlcError:
        return
    assert normalize_tlc(once) == once


@given(tlc_text)
def test_normalized_value_has_no_edge_spaces_or_controls(raw: str) -> None:
    try:
        value = normalize_tlc(raw)
    except TlcError:
        return
    assert value == value.strip(" ")
    assert "  " not in value
    assert not any(ord(ch) < 0x20 or ord(ch) == 0x7F for ch in value)


@given(st.from_regex(r"[0-9]{13}", fullmatch=True))
def test_exactly_one_check_digit_is_valid(body: str) -> None:
    assert sum(gtin_check_digit_ok(body + str(d)) for d in range(10)) == 1


@given(st.from_regex(r"[0-9A-Za-z\-./]{1,20}", fullmatch=True))
def test_lot_round_trips_through_both_forms(lot: str) -> None:
    human = parse_gs1(f"(01)10614141000415(10){lot}")
    raw = parse_gs1(f"]C10110614141000415\x1d10{lot}")
    assert human == raw
    assert human.summary["lot"] == lot
