# Research & Provenance Guide

This directory contains the primary record, structured forecaster dataset, and master source ledger for **Where Do You Land?**.

## Files

| File | Purpose |
|---|---|
| [conversation-record.md](conversation-record.md) | Complete timestamped summary of the 27 Nov 2026 session between Arthur and Gemini 4 Neon (including the Critic subagent audit and `already-past-us.vercel.app` inspection). |
| [forecasters.json](forecasters.json) | Machine-readable dataset of 22 participants, forecasting collectives, markets, lab leaders, and independent researchers, with explicit `scope`, `updated_post_nov20`, `provenance_tag`, and `source_ids`. |
| [sources.csv](sources.csv) | Master ledger of all referenced events, papers, repositories, benchmarks, and forecasts. |

## Provenance Taxonomy

- **`Conversation-recorded`**: Direct statements, probability tables, model outputs, and timeline commitments produced in the 27 Nov 2026 conversation.
- **`Verified`**: Independently checked by third-party researchers, formal theorem-prover kernels (e.g., Lean FRO / Mathlib), peer-reviewed publications, or independent preprints.
- **`Vendor-reported`**: Announced by a model developer, executive, filing, or company blog without independent external confirmation.
- **`Estimate`**: Modelled projection or probabilistic forecast from a named team, evaluator, or forecasting platform.
- **`Market`**: Live prediction market contract pricing (Polymarket, Kalshi, Manifold).

## URL Integrity Policy

No article slug or deep URL is ever guessed or synthesized from memory:
- Canonical URLs directly confirmed in this session (e.g., `https://already-past-us.vercel.app`, `https://github.com/lsernau/grh-lean`, `https://arxiv.org/abs/2605.20695`, `https://aifutures.org`, `https://metr.org`, `https://epoch.ai`, `https://forecastbench.org`, `https://metaculus.com`) are recorded directly.
- Facts retrieved from live web-search summaries on 27 Nov 2026 whose exact deep-link slug was wrapped in search redirects are marked `url_status = canonical_url_pending` alongside their exact verified publisher domain so canonical deep links can be pinned cleanly during Phase 2 before public launch.
