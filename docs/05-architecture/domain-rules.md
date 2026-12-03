# Domain Rules (deterministic, shared by device and server)

These rules are implemented **twice**: in TypeScript (`packages/domain-ts`, used on the phone) and in Python (`services/api/traceability/domain`, used on the server). Both must pass the same JSON test vectors in `packages/contracts/test-vectors/`. To change a rule, update this doc, the vectors and **both** implementations in one PR. TLC rules carry regulatory meaning, so they also need human approval (CLAUDE.md §2).

## TLC normalization

`normalize_tlc(raw) → normalized | error`. The raw value is always stored as captured (Law B-3). The normalized value is used for matching (auto-linkage) and search. Steps, in order:

1. Unicode **NFC** normalization.
2. Replace each whitespace character in {U+0009–U+000D, U+0020, U+00A0} with U+0020 (space).
3. Remove the remaining control characters U+0000–U+001F and U+007F. This removes the GS1 FNC1/GS separator U+001D.
4. Trim spaces at both ends.
5. If the value starts with `(10)` (the GS1 "batch/lot" AI in human-readable form), remove that prefix and trim again. **No other AI prefix is removed.**
6. Collapse runs of spaces into one space.
7. Uppercase **ASCII letters only** (a–z → A–Z). Other letters (ñ, é) are left unchanged, because Unicode case mapping differs between languages and versions.
8. An empty result is the error `EMPTY_TLC`. More than 100 characters (counted as Unicode code points) is the error `TLC_TOO_LONG`.

Explicitly **not** done (no fuzzy matching): removing hyphens, dots or leading zeros; mapping O↔0 or I↔1; any spelling correction.

## GS1 parsing

`parse_gs1(input) → {elements[], gtin, lot, pack_date, best_before, expiry, count, serial, sscc} | error(code, ai)`

**Accepted forms**
- Human-readable: `(01)10614141000415(10)A882(13)261001`. A value runs until the next `(`, so a value containing `(` can't be read in this form.
- Raw, from a scanner: an optional symbology identifier (`]` + 2 characters, e.g. `]C1`, `]d2`, `]Q3`) followed by AI+value pairs. A variable-length field ends at FNC1 (U+001D) or at the end of the input.

**Supported AIs** (the MVP subset; anything else is `UNSUPPORTED_AI`)

| AI | Meaning | Format | Summary field |
|---|---|---|---|
| 00 | SSCC | 18 digits | `sscc` |
| 01 | GTIN | 14 digits + mod-10 check digit | `gtin` |
| 02 | GTIN of contained items | 14 digits + check digit | — |
| 10 | Batch/lot | 1–20 characters from the GS1 set | `lot` |
| 11 | Production date | 6 digits YYMMDD | — |
| 13 | Packaging date | 6 digits | `pack_date` |
| 15 | Best before | 6 digits | `best_before` |
| 17 | Expiry | 6 digits | `expiry` |
| 21 | Serial | 1–20 characters from the GS1 set | `serial` |
| 37 | Count of trade items | 1–8 digits | `count` |
| 400 | Customer PO number | 1–30 characters from the GS1 set | — |
| 414 | GLN | 13 digits | — |
| 3100–3105 | Net weight, kg (last digit = decimal places) | 6 digits | — |
| 3200–3205 | Net weight, lb | 6 digits | — |

The GS1 character set is: `! " % & ' ( ) * + , - . / 0-9 : ; < = > ? A-Z _ a-z`.

**Errors:** `NOT_GS1` (empty, malformed, or doesn't start with an AI) · `UNSUPPORTED_AI` · `BAD_LENGTH` · `NOT_NUMERIC` · `INVALID_CHARACTER` · `BAD_CHECK_DIGIT` · `DUPLICATE_AI`.

Dates are returned **raw** (`YYMMDD`). Turning them into calendar dates depends on the GS1 century rule and on "DD = 00" (meaning end of month). That happens at the edge with an explicit reference date, not in this pure parser. The parser never normalizes the lot. Callers pass `lot` to `normalize_tlc`.
