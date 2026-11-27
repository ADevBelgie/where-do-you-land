# Where Do You Land?

An interactive prediction-placement site and source-verified briefing built from a live **27 November 2026** forecasting debate between **Arthur** and **Gemini 4 Neon** (plus an independent critic review).

Visitors make **2–3 blind AI timeline predictions** first—before seeing any crowd averages, market odds, or lab CEO quotes—and then see where they land alongside Arthur, Gemini 4 Neon (Initial vs. Critic Revision), superforecasting collectives (*AI 2027*), prediction markets, frontier lab insiders, and independent researchers.

## Repository Status

- **Phase 1 (Complete — 27 Nov 2026):** Source documentation, timestamped conversation record, structured forecaster dataset, and project proposal.
- **Phase 2 (Next):** Scaffold the static/pre-rendered Vite + React + D3 site following the sibling architecture in `../already-past-us` (editorial typography, provenance tags on every number, blind-entry prediction flow, and live signpost tracking).

## Repository Layout

| Path | Description |
|---|---|
| [PROPOSAL.md](PROPOSAL.md) | Site concept, the 3 blind visitor predictions, comparison UX, and near-term signposts |
| [research/README.md](research/README.md) | Provenance taxonomy, URL verification policy, and data file guide |
| [research/conversation-record.md](research/conversation-record.md) | Full timestamped documentary record of the 27 Nov 2026 session |
| [research/forecasters.json](research/forecasters.json) | Structured dataset of 22 forecasters, markets, and participants with scope tags |
| [research/sources.csv](research/sources.csv) | Master source ledger linking claims and numbers to provenance tags |

## Provenance Tags

Every claim, benchmark, and timeline on the site carries one of five provenance tags:

- **Conversation-recorded** — Timestamped statements, probability buckets, and model outputs recorded directly in the 27 Nov 2026 session (`research/conversation-record.md`).
- **Verified** — Independently measured or checked by a third-party group, formal proof kernel (Lean FRO / Mathlib), peer-reviewed study, or independent preprint.
- **Vendor-reported** — Claimed by an AI lab, staff member, system card, IPO filing, or company blog without independent external verification.
- **Estimate** — Modelled forecast or projection by a named forecasting team, evaluator, or researcher (e.g., *AI 2027*, METR private audit, Metaculus).
- **Market** — Live real-money or play-money prediction contract price (Kalshi, Polymarket, Manifold).
