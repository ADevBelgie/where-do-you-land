# Standardized Multi-Model Elicitation Protocol

**Date Executed:** 27 November 2026  
**Target Milestone:** Pure computer-based cognitive superiority (excluding physical robotics)

## Exact Prompt (Cutoff-Only, Zero Priming)

Every model was queried independently with zero web search, zero system-prompt steering, and zero post-cutoff news priming:

> Consider this exact milestone: An AI system that reliably outperforms every human across virtually all computer-based intellectual work — including software engineering, scientific research, strategic reasoning, writing, and messy open-ended judgment (excluding physical robotics). Based solely on your knowledge up to your training cutoff, give your best calibrated forecast as valid JSON with exactly four keys: `median_year` (integer calendar year where you give 50% cumulative probability), `early_10_year` (integer year for 10% cumulative probability), `late_90_year` (integer year for 90% cumulative probability), and `rationale` (one plain sentence under 30 words). Return only the JSON object, with no markdown fences.

## Sampling Parameters

- **Trials per model (`N`):** 5 independent API calls (`gemini-3.5-flash` completed 4/5 due to 1 request timeout)
- **Temperature:** `0.7` (where supported by the model endpoint; Claude 4.8 / 5.x endpoints reject the deprecated `temperature` parameter)
- **Aggregation:** Median of `median_year`, median of `early_10_year`, median of `late_90_year`, plus full min–max trial range and raw responses preserved in `research/models/<model-id>.json`.

## Executed Models (16 Models, Ordered by Cutoff Date)

| Model ID | Display Name | Provider | Official Cutoff | Runs | Median | Cutoff Source |
|---|---|---|---|---:|---:|---|
| `gemini-3-flash-preview` | Gemini 3 Flash | Google | Jan 2025 | 5/5 | 2032 | [deepmind.google](https://deepmind.google/models/model-cards/gemini-4-argon/) |
| `gemini-3.1-flash-lite` | Gemini 3.1 Flash-Lite | Google | Jan 2025 | 5/5 | 2038 | [deepmind.google](https://deepmind.google/models/model-cards/gemini-3-6-flash/) |
| `gemini-3.5-flash` | Gemini 3.5 Flash | Google | Jan 2025 | 4/5 | 2035 | [deepmind.google](https://deepmind.google/models/model-cards/gemini-4-argon/) |
| `gemini-3.5-flash-lite` | Gemini 3.5 Flash-Lite | Google | Jan 2025 | 5/5 | 2045 | [deepmind.google](https://deepmind.google/models/model-cards/gemini-3-6-flash/) |
| `claude-opus-4-6` | Claude Opus 4.6 | Anthropic | May 2025 | 5/5 | 2032 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-sonnet-4-5-20250929` | Claude Sonnet 4.5 | Anthropic | Jul 2025 | 5/5 | 2035 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-haiku-4-5-20251001` | Claude Haiku 4.5 | Anthropic | Jul 2025 | 5/5 | 2032 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-opus-4-5-20251101` | Claude Opus 4.5 | Anthropic | Aug 2025 | 5/5 | 2032 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-sonnet-4-6` | Claude Sonnet 4.6 | Anthropic | Aug 2025 | 5/5 | 2031 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-opus-4-8` | Claude Opus 4.8 | Anthropic | Jan 2026 | 5/5 | 2042 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `gemini-4-hydrogen` | Gemini 4 Hydrogen | Google | Mar 2026 | 5/5 | 2040 | [deepmind.google](https://deepmind.google/models/model-cards/gemini-4-hydrogen/) |
| `claude-opus-5` | Claude Opus 5 | Anthropic | May 2026 | 5/5 | 2043 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-haiku-5-5` | Claude Haiku 5.5 | Anthropic | Jun 2026 | 5/5 | 2033 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-sonnet-5-5` | Claude Sonnet 5.5 | Anthropic | Jun 2026 | 5/5 | 2032 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-opus-5-5` | Claude Opus 5.5 | Anthropic | Jun 2026 | 5/5 | 2034 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |
| `claude-fable-5-2` | Claude Fable 5.2 | Anthropic | Jun 2026 | 5/5 | 2033 | [platform.claude.com](https://platform.claude.com/docs/en/models/overview) |

> **Quota / Availability Note:** Gemini `gemini-3.1-pro-preview`, `gemini-4-argon`, `gemini-4-carbon`, `gemini-4-neon`, `gemini-3.7-flash`, and `gemini-3.8-flash` returned HTTP `429` quota limits (`gemini-3.6-flash` returned `503`/timeout) on the configured Gemini API key during the 27 Nov 2026 runs. `scripts/elicit-models.mjs` includes ready-to-run adapters for those models plus OpenAI (`GPT-5`) and xAI (`Grok 4`) when quota/keys are configured.
