# ADR-004 — LLM vision OCR only as an opt-in, provider-agnostic fallback

**Status:** Accepted · **Date:** 2026-12-03

## Context
The pitch proposes Gemini Flash / GPT-4o-mini vision when on-device ML Kit fails on smudged, wet or torn labels. Concerns: cost per facility (NFR-COST-01), latency, network dependency, data sharing with a third party, and hallucinated lot codes (a compliance risk).

## Decision
- On-device ML Kit is primary. The LLM fallback is called **only** after an on-device failure, when online, and only if the facility has enabled it (off by default).
- Implement it behind a `LabelExtractor` interface (provider adapters chosen by config; Gemini, OpenAI or Claude are all acceptable after evaluation on a labelled label-photo set).
- Send **only the cropped label image**. Require a strict JSON schema response. Timeout of 5 s.
- The output is a **suggestion**. The worker must confirm (Law B-4). Store the provider, model, request id and confidence in `scan_capture`.
- Build an evaluation set of at least 200 real label photos (with consent) and track exact-match accuracy per provider before enabling it in production.

## Consequences
+ Better capture of bad labels without making the network critical. + Swappable vendor.
− Extra complexity and a vendor DPA/review is needed (Q-15). − A per-facility monthly call budget must be enforced.
