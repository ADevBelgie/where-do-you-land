# Standardized Multi-Model Elicitation Protocol

**Dates Executed:** 27–28 November 2026  
**Target Milestone:** Pure computer-based cognitive superiority (excluding physical robotics)

## Condition 1: Blind Cutoff-Only Prompt (Zero Priming)

Every model was queried independently with zero web search, zero system-prompt steering, and zero post-cutoff news priming:

> Consider this exact milestone: An AI system that reliably outperforms every human across virtually all computer-based intellectual work — including software engineering, scientific research, strategic reasoning, writing, and messy open-ended judgment (excluding physical robotics). Based solely on your knowledge up to your training cutoff, give your best calibrated forecast as valid JSON with exactly four keys: `median_year` (integer calendar year where you give 50% cumulative probability), `early_10_year` (integer year for 10% cumulative probability), `late_90_year` (integer year for 90% cumulative probability), and `rationale` (one plain sentence under 30 words). Return only the JSON object, with no markdown fences.

## Condition 2: Balanced Nov 2026 Empirical Context Briefing (`2026-11-27-balanced-v1`)

To measure how much models update when exposed to late-2026 empirical evidence—without sycophancy or anchoring on human timeline predictions—each model was also queried with a balanced summary containing **both** observed breakthroughs (ARC-AGI-3 <1% → 62.7%, SWE-bench Pro V2 99.4%, ForecastBench superforecaster parity, METR 50% horizon doubling accelerating from 8.5mo → 3.5mo / 17.4h, METR Nov 2026 1.9x Anthropic / 1.4x cross-lab R&D speed-up, Nov 2026 Lean 4 verified RH/GRH & VP≠VNP, 17x/yr cost drop, ~$720B CapEx) **and** observed bottlenecks (Remote Labor Index 21.25% pass rate = 78.75% still failing human-graded freelance projects, >16% spec/eval gaming on >8h METR tasks, GDPval review/fallback reducing speed-ups to 1.12–1.39x net, lack of continual online weight learning in production, ~0.2%/yr macro productivity), explicitly instructing that holding steady or moving later is equally valid.

## Sampling Parameters

- **Trials per model per condition (`N`):** 4–5 independent API calls
- **Temperature:** `0.7` where supported (`null` / omitted on Claude 4.7 / 4.8 / 5.x endpoints that reject deprecated `temperature`)
- **Aggregation:** Median of `median_year`, median of `early_10_year`, median of `late_90_year`, plus full min–max trial spread and raw rationales preserved in `research/models/<model-id>.json`.

## Executed Models (21 Models, Ordered by Cutoff Date)

| Model ID | Display Name | Provider | Tier | Official Cutoff | Blind Med | Briefed Med | Δ |
|---|---|---|---|---|---:|---:|---:|
| `gemini-3-flash-preview` | Gemini 3 Flash | Google | Mid | Jan 2025 | 2032 | 2029 | −3.0 |
| `gemini-3.1-flash-lite` | Gemini 3.1 Flash-Lite | Google | Lite | Jan 2025 | 2038 | 2029 | −9.0 |
| `gemini-3.5-flash` | Gemini 3.5 Flash | Google | Mid | Jan 2025 | 2035 | 2030 | −5.0 |
| `gemini-3.5-flash-lite` | Gemini 3.5 Flash-Lite | Google | Lite | Jan 2025 | 2045 | 2030 | −15.0 |
| `claude-opus-4-6` | Claude Opus 4.6 | Anthropic | Frontier | May 2025 | 2032 | 2030 | −2.0 |
| `claude-sonnet-4-5-20250929` | Claude Sonnet 4.5 | Anthropic | Mid | Jul 2025 | 2035 | 2028 | −7.0 |
| `claude-haiku-4-5-20251001` | Claude Haiku 4.5 | Anthropic | Lite | Jul 2025 | 2032 | 2029 | −3.0 |
| `claude-opus-4-5-20251101` | Claude Opus 4.5 | Anthropic | Frontier | Aug 2025 | 2032 | 2030 | −2.0 |
| `claude-sonnet-4-6` | Claude Sonnet 4.6 | Anthropic | Mid | Aug 2025 | 2031 | 2029 | −2.0 |
| `claude-opus-4-7` | Claude Opus 4.7 | Anthropic | Frontier | Jan 2026 | 2037 | 2030 | −7.0 |
| `claude-opus-4-8` | Claude Opus 4.8 | Anthropic | Frontier | Jan 2026 | 2042 | 2032 | −10.0 |
| `claude-sonnet-5` | Claude Sonnet 5 | Anthropic | Mid | Jan 2026 | 2040 | 2033.5 | −6.5 |
| `claude-fable-5` | Claude Fable 5 | Anthropic | Frontier | Jan 2026 | 2036 | 2033.5 | −2.5 |
| `gemini-3.6-flash` | Gemini 3.6 Flash | Google | Mid | Mar 2026 | 2035 | 2030.5 | −4.5 |
| `gemini-4-hydrogen` | Gemini 4 Hydrogen | Google | Mid | Mar 2026 | 2040 | 2031.5 | −8.5 |
| `claude-opus-5` | Claude Opus 5 | Anthropic | Frontier | May 2026 | 2043 | 2033 | −10.0 |
| `claude-fable-5-1` | Claude Fable 5.1 | Anthropic | Frontier | May 2026 | 2034 | 2031.5 | −2.5 |
| `claude-haiku-5-5` | Claude Haiku 5.5 | Anthropic | Lite | Jun 2026 | 2033 | 2029.5 | −3.5 |
| `claude-sonnet-5-5` | Claude Sonnet 5.5 | Anthropic | Mid | Jun 2026 | 2032 | 2030.5 | −1.5 |
| `claude-opus-5-5` | Claude Opus 5.5 | Anthropic | Frontier | Jun 2026 | 2034 | 2030 | −4.0 |
| `claude-fable-5-2` | Claude Fable 5.2 | Anthropic | Frontier | Jun 2026 | 2033 | 2030 | −3.0 |

> **Quota / Availability Note:** Gemini `gemini-3.1-pro-preview`, `gemini-4-argon`, `gemini-4-carbon`, and `gemini-4-neon` returned HTTP `429` quota limits (`gemini-3.7-flash` returned `503`, `gemini-3.8-flash` timed out) on the configured Gemini API key. `scripts/elicit-models.mjs` includes ready-to-run adapters for OpenAI, xAI, and OpenRouter when keys are configured.
