# Where Do You Land?

An interactive prediction-placement site built around a **27 November 2026** empirical baseline.

Visitors answer **one plain-English, single-year question blind** before seeing any external forecasts—and then immediately see where they land alongside:
- **21 tracked forecasters, labs, collectives, and prediction markets** organized cleanly by **when each prediction was made** (plus exact milestone scope tags),
- **11 pre-2020 → 2026 historical shifts** showing how much pioneers (Hassabis, Hinton, Bengio, Altman, Chollet, Metaculus) moved vs. anchors who held steady (Kurzweil, Legg, Brooks),
- **13 standardized AI model elicitations** (Claude & Gemini families queried with an identical cutoff-only prompt across N=4–5 trials each, tagged with official training cutoffs).

## Repository Layout

| Path | Description |
|---|---|
| `research/people/*.md` | Individual Markdown + YAML source files for all 21 tracked people, collectives, and prediction markets (with pre-2020 & 2026 quotes and verified primary URLs) |
| `research/models/*.json` | Standardized N=4–5 trial JSON outputs for each tested LLM, plus `PROTOCOL.md` |
| `scripts/elicit-models.mjs` | Reproducible multi-provider LLM elicitation harness (Anthropic, Google Gemini, OpenAI, xAI) |
| `scripts/build-data.mjs` | Validates all person & model files and compiles `src/data/site-data.json` |
| `src/` | Vite + React + D3 editorial site (`BlindEntry`, `LandingSummary`, `TimelineSpectrum`, `ShiftDumbbell`, `ModelElicitation`, `SourceDirectory`) |

## Commands

```bash
npm install
npm run dev      # builds site data + starts Vite on http://localhost:5182
npm run check    # validates all research/people/*.md & research/models/*.json
npm run build    # check + production build in dist/
npm run elicit   # re-run standardized LLM elicitation via configured API keys
```
