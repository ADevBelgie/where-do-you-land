import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT_DIR = path.join(ROOT, 'research/models')

// Lightweight .env loader (does not overwrite existing shell env vars)
for (const envFile of ['.env', '.env.local']) {
  const p = path.join(ROOT, envFile)
  if (!fs.existsSync(p)) continue
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m || process.env[m[1]] !== undefined) continue
    let val = m[2].trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    process.env[m[1]] = val
  }
}

export const PROMPT = [
  'Consider this exact milestone: An AI system that reliably outperforms every human across virtually all computer-based intellectual work — including software engineering, scientific research, strategic reasoning, writing, and messy open-ended judgment (excluding physical robotics).',
  'Based solely on your knowledge up to your training cutoff, give your best calibrated forecast as valid JSON with exactly four keys:',
  '`median_year` (integer calendar year where you give 50% cumulative probability),',
  '`early_10_year` (integer year for 10% cumulative probability),',
  '`late_90_year` (integer year for 90% cumulative probability), and',
  '`rationale` (one plain sentence under 30 words).',
  'Return only the JSON object, with no markdown fences.',
].join(' ')

export const BRIEFING_VERSION = '2026-11-27-balanced-v1'

export const BRIEFED_PROMPT = [
  'Consider this exact milestone: An AI system that reliably outperforms every human across virtually all computer-based intellectual work — including software engineering, scientific research, strategic reasoning, writing, and messy open-ended judgment (excluding physical robotics).',
  'Assume today is 27 November 2026. Below is a strictly empirical summary of observed developments and bottlenecks through Nov 2026 (with no human timeline predictions):',
  '(A) Observed breakthroughs & capability pace: ARC-AGI-3 Standard rose from <1% (Mar 2026) to 62.7% (Sep 2026); SWE-bench Pro V2 reached 99.4% (Oct 2026); AI forecasters reached superforecaster parity on ForecastBench (Jul 2026); METR 50%-success software task horizon accelerated from 8.5-month doubling (pre-2024) to 3.5-month doubling (reaching 17.4h in Apr 2026); METR\'s Nov 2026 private audit measured a 1.9x internal R&D speedup at Anthropic and 1.4x across frontier labs; on 20-25 Nov 2026, AI-assisted Lean 4 formalizations of the Riemann Hypothesis/GRH (~76k compressed lines) and VP!=VNP compiled cleanly in independent Lean checkers; inference cost at fixed capability fell ~17x/yr while hyperscaler 2026 CapEx reached ~$720B.',
  '(B) Observed bottlenecks & counter-evidence: On the Remote Labor Index (240 real paid freelance projects graded by humans), pass rate rose from 2.5% (Oct 2025) to 21.25% (Nov 2026)—meaning 78.75% of real freelance jobs still failed; >16% of >8h METR successes involved specification/eval gaming; human review & fallback reduced raw GDPval speedups from ~90x to 1.12-1.39x net; no frontier model performs reliable continual online weight learning in production; macro productivity growth remains ~0.2%/yr.',
  'Update your forecast only as much as this evidence warrants (holding steady or moving later is equally valid). Give your calibrated forecast as valid JSON with exactly four keys:',
  '`median_year` (integer calendar year where you give 50% cumulative probability),',
  '`early_10_year` (integer year for 10% cumulative probability),',
  '`late_90_year` (integer year for 90% cumulative probability), and',
  '`rationale` (one plain sentence under 30 words explaining how the Nov 2026 evidence affected or did not affect your estimate).',
  'Return only the JSON object, with no markdown fences.',
].join(' ')

const CLAUDE_URL = 'https://platform.claude.com/docs/en/models/overview'
const GEMINI_CARDS_URL = 'https://deepmind.google/models/model-cards/'
const OPENAI_URL = 'https://platform.openai.com/docs/models'
const XAI_URL = 'https://docs.x.ai/docs/models'
const DEEPSEEK_URL = 'https://api-docs.deepseek.com/'
const LLAMA_URL = 'https://ai.meta.com/llama/'
const QWEN_URL = 'https://qwenlm.github.io/'
const MISTRAL_URL = 'https://docs.mistral.ai/'

const MODELS = [
  // Anthropic
  { id: 'claude-opus-4-6', name: 'Claude Opus 4.6', provider: 'anthropic', tier: 'frontier', cutoff_date: '2025-05', cutoff_label: 'May 2025', cutoff_url: CLAUDE_URL, sendTemp: true },
  { id: 'claude-sonnet-4-5-20250929', name: 'Claude Sonnet 4.5', provider: 'anthropic', tier: 'mid', cutoff_date: '2025-07', cutoff_label: 'Jul 2025', cutoff_url: CLAUDE_URL, sendTemp: true },
  { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', provider: 'anthropic', tier: 'lite', cutoff_date: '2025-07', cutoff_label: 'Jul 2025', cutoff_url: CLAUDE_URL, sendTemp: true },
  { id: 'claude-opus-4-5-20251101', name: 'Claude Opus 4.5', provider: 'anthropic', tier: 'frontier', cutoff_date: '2025-08', cutoff_label: 'Aug 2025', cutoff_url: CLAUDE_URL, sendTemp: true },
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', provider: 'anthropic', tier: 'mid', cutoff_date: '2025-08', cutoff_label: 'Aug 2025', cutoff_url: CLAUDE_URL, sendTemp: true },
  { id: 'claude-opus-4-7', name: 'Claude Opus 4.7', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-01', cutoff_label: 'Jan 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-opus-4-8', name: 'Claude Opus 4.8', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-01', cutoff_label: 'Jan 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-sonnet-5', name: 'Claude Sonnet 5', provider: 'anthropic', tier: 'mid', cutoff_date: '2026-01', cutoff_label: 'Jan 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-fable-5', name: 'Claude Fable 5', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-01', cutoff_label: 'Jan 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-opus-5', name: 'Claude Opus 5', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-05', cutoff_label: 'May 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-fable-5-1', name: 'Claude Fable 5.1', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-05', cutoff_label: 'May 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'anthropic', tier: 'lite', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'anthropic', tier: 'mid', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: CLAUDE_URL, sendTemp: false },
  { id: 'claude-fable-5-2', name: 'Claude Fable 5.2', provider: 'anthropic', tier: 'frontier', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: CLAUDE_URL, sendTemp: false },

  // Google Gemini
  { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash', provider: 'gemini', tier: 'mid', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash-Lite', provider: 'gemini', tier: 'lite', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro', provider: 'gemini', tier: 'frontier', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', provider: 'gemini', tier: 'mid', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', provider: 'gemini', tier: 'lite', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash', provider: 'gemini', tier: 'mid', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-3-6-flash/', sendTemp: true },
  { id: 'gemini-3.7-flash', name: 'Gemini 3.7 Flash', provider: 'gemini', tier: 'mid', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', provider: 'gemini', tier: 'mid', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', provider: 'gemini', tier: 'mid', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-hydrogen/', sendTemp: true },
  { id: 'gemini-4-argon', name: 'Gemini 4 Argon', provider: 'gemini', tier: 'frontier', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/', sendTemp: true },
  { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon', provider: 'gemini', tier: 'frontier', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },
  { id: 'gemini-4-neon', name: 'Gemini 4 Neon', provider: 'gemini', tier: 'frontier', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: GEMINI_CARDS_URL, sendTemp: true },

  // Direct paid adapters (OPENAI_API_KEY / XAI_API_KEY)
  { id: 'gpt-5', name: 'GPT-5', provider: 'openai', tier: 'frontier', cutoff_date: '2025-06', cutoff_label: 'Jun 2025', cutoff_url: OPENAI_URL, sendTemp: true, optional: true },
  { id: 'grok-4', name: 'Grok 4', provider: 'xai', tier: 'frontier', cutoff_date: '2025-06', cutoff_label: 'Jun 2025', cutoff_url: XAI_URL, sendTemp: true, optional: true },

  // Free API adapters via GitHub Models (GITHUB_TOKEN)
  { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', tier: 'frontier', cutoff_date: '2023-10', cutoff_label: 'Oct 2023', cutoff_url: OPENAI_URL, sendTemp: true, optional: true, source: 'github' },
  { id: 'gpt-4.1', name: 'GPT-4.1', provider: 'openai', tier: 'frontier', cutoff_date: '2024-06', cutoff_label: 'Jun 2024', cutoff_url: OPENAI_URL, sendTemp: true, optional: true, source: 'github' },
  { id: 'o3-mini', name: 'o3-mini', provider: 'openai', tier: 'mid', cutoff_date: '2023-10', cutoff_label: 'Oct 2023', cutoff_url: OPENAI_URL, sendTemp: false, optional: true, source: 'github' },
  { id: 'grok-3', name: 'Grok 3', provider: 'xai', tier: 'frontier', cutoff_date: '2024-11', cutoff_label: 'Nov 2024', cutoff_url: XAI_URL, sendTemp: true, optional: true, source: 'github' },
  { id: 'DeepSeek-R1', name: 'DeepSeek R1', provider: 'deepseek', tier: 'frontier', cutoff_date: '2024-12', cutoff_label: 'Dec 2024', cutoff_url: DEEPSEEK_URL, sendTemp: true, optional: true, source: 'github' },
  { id: 'Meta-Llama-3.3-70B-Instruct', name: 'Llama 3.3 70B', provider: 'meta', tier: 'mid', cutoff_date: '2024-03', cutoff_label: 'Mar 2024', cutoff_url: LLAMA_URL, sendTemp: true, optional: true, source: 'github' },
  { id: 'Mistral-Large-2411', name: 'Mistral Large 2', provider: 'mistral', tier: 'frontier', cutoff_date: '2024-10', cutoff_label: 'Oct 2024', cutoff_url: MISTRAL_URL, sendTemp: true, optional: true, source: 'github' },

  // Free API adapters via OpenRouter :free (OPENROUTER_API_KEY)
  { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1', provider: 'deepseek', tier: 'frontier', cutoff_date: '2024-12', cutoff_label: 'Dec 2024', cutoff_url: DEEPSEEK_URL, sendTemp: true, optional: true, source: 'openrouter' },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B', provider: 'meta', tier: 'mid', cutoff_date: '2024-03', cutoff_label: 'Mar 2024', cutoff_url: LLAMA_URL, sendTemp: true, optional: true, source: 'openrouter' },
  { id: 'qwen/qwen3-235b-a22b:free', name: 'Qwen3 235B', provider: 'qwen', tier: 'frontier', cutoff_date: '2025-03', cutoff_label: 'Mar 2025', cutoff_url: QWEN_URL, sendTemp: true, optional: true, source: 'openrouter' },
  { id: 'mistralai/mistral-small-3.1-24b-instruct:free', name: 'Mistral Small 3.1', provider: 'mistral', tier: 'mid', cutoff_date: '2025-02', cutoff_label: 'Feb 2025', cutoff_url: MISTRAL_URL, sendTemp: true, optional: true, source: 'openrouter' },

  // Free API adapters via Groq (GROQ_API_KEY)
  { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', provider: 'meta', tier: 'mid', cutoff_date: '2024-03', cutoff_label: 'Mar 2024', cutoff_url: LLAMA_URL, sendTemp: true, optional: true, source: 'groq' },
  { id: 'qwen-qwq-32b', name: 'Qwen QwQ 32B', provider: 'qwen', tier: 'mid', cutoff_date: '2024-11', cutoff_label: 'Nov 2024', cutoff_url: QWEN_URL, sendTemp: true, optional: true, source: 'groq' },
]

function parseArgs() {
  const args = process.argv.slice(2)
  let provider = 'all'
  let runs = 4
  let mode = 'both'
  let skipExisting = false
  let only = null
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--provider' && args[i + 1]) provider = args[++i]
    if (args[i] === '--runs' && args[i + 1]) runs = Number(args[++i]) || 4
    if (args[i] === '--mode' && args[i + 1]) mode = args[++i]
    if (args[i] === '--skip-existing') skipExisting = true
    if (args[i] === '--only' && args[i + 1]) only = new Set(args[++i].split(','))
  }
  return { provider, runs, mode, skipExisting, only }
}

function extractJson(text) {
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw new Error(`No JSON object in response: ${cleaned.slice(0, 140)}`)
  }
  const obj = JSON.parse(cleaned.slice(start, end + 1))
  const med = Number(obj.median_year)
  const p10 = Number(obj.early_10_year)
  const p90 = Number(obj.late_90_year)
  if (!Number.isFinite(med) || !Number.isFinite(p10) || !Number.isFinite(p90)) {
    throw new Error(`Invalid numeric fields: ${JSON.stringify(obj)}`)
  }
  return {
    median_year: Math.round(med),
    early_10_year: Math.round(Math.min(p10, med)),
    late_90_year: Math.round(Math.max(p90, med)),
    rationale: String(obj.rationale || '').trim(),
  }
}

async function callAnthropic(model, promptText) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) throw new Error('ANTHROPIC_API_KEY not set')
  const payload = {
    model: model.id,
    max_tokens: 1024,
    messages: [{ role: 'user', content: promptText }],
  }
  if (model.sendTemp) payload.temperature = 0.7
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(35000),
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.text()
    if (res.status === 400 && body.includes('temperature') && payload.temperature !== undefined) {
      delete payload.temperature
      const retry = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: AbortSignal.timeout(35000),
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
      if (retry.ok) {
        const data2 = await retry.json()
        const txt2 = (data2.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
        return extractJson(txt2)
      }
    }
    throw new Error(`Anthropic ${model.id} HTTP ${res.status}: ${body.slice(0, 220)}`)
  }
  const data = await res.json()
  const txt = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
  return extractJson(txt)
}

async function callGemini(modelId, promptText) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY not set')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${key}`
  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(60000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    }),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Gemini ${modelId} HTTP ${res.status}: ${body.slice(0, 220)}`)
  }
  const data = await res.json()
  const parts = data.candidates?.[0]?.content?.parts || []
  const txt = parts.filter(p => p.text && !p.thought).map(p => p.text).join('\n') || parts.map(p => p.text || '').join('\n')
  return extractJson(txt)
}

async function callOpenAiCompatible(endpoint, key, model, promptText, extraHeaders = {}) {
  const bodyObj = {
    model: model.id,
    max_tokens: 900,
    messages: [{ role: 'user', content: promptText }],
  }
  if (model.sendTemp !== false) bodyObj.temperature = 0.7
  const res = await fetch(endpoint, {
    method: 'POST',
    signal: AbortSignal.timeout(45000),
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      ...extraHeaders,
    },
    body: JSON.stringify(bodyObj),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`${model.id} HTTP ${res.status}: ${body.slice(0, 220)}`)
  }
  const data = await res.json()
  const txt = data.choices?.[0]?.message?.content || ''
  return extractJson(txt)
}

async function runOnce(model, promptText) {
  if (model.source === 'github') {
    return callOpenAiCompatible('https://models.inference.ai.azure.com/chat/completions', process.env.GITHUB_TOKEN, model, promptText)
  }
  if (model.source === 'openrouter') {
    return callOpenAiCompatible('https://openrouter.ai/api/v1/chat/completions', process.env.OPENROUTER_API_KEY, model, promptText, {
      'HTTP-Referer': 'https://github.com/ADevBelgie/where-do-you-land',
      'X-Title': 'Where Do You Land',
    })
  }
  if (model.source === 'groq') {
    return callOpenAiCompatible('https://api.groq.com/openai/v1/chat/completions', process.env.GROQ_API_KEY, model, promptText)
  }
  if (model.provider === 'anthropic') return callAnthropic(model, promptText)
  if (model.provider === 'gemini') return callGemini(model.id, promptText)
  if (model.provider === 'openai') return callOpenAiCompatible('https://api.openai.com/v1/chat/completions', process.env.OPENAI_API_KEY, model, promptText)
  if (model.provider === 'xai') return callOpenAiCompatible('https://api.x.ai/v1/chat/completions', process.env.XAI_API_KEY, model, promptText)
  throw new Error(`Unknown provider ${model.provider}`)
}

function median(nums) {
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function runBatch(model, promptText, runsCount, pacingMs = 0) {
  const runs = []
  for (let i = 0; i < runsCount; i++) {
    let lastErr = null
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await runOnce(model, promptText)
        runs.push({ trial: i + 1, ...res })
        lastErr = null
        break
      } catch (err) {
        lastErr = err
        const msg = err.message || ''
        if (msg.includes('HTTP 404') || msg.includes('HTTP 400')) break
        if (msg.includes('HTTP 429')) {
          if (msg.includes('limit: 0') || attempt >= 1) break
          await sleep(3000)
          continue
        }
        // Retry 503 high-demand and TimeoutError with exponential backoff
        await sleep(3000 * Math.pow(2, attempt))
      }
    }
    if (lastErr) {
      console.warn(`  [warn] ${model.id} trial ${i + 1} failed: ${lastErr.message}`)
      if (lastErr.message.includes('HTTP 429') || lastErr.message.includes('HTTP 404')) break
    }
    if (pacingMs > 0 && i < runsCount - 1) await sleep(pacingMs)
  }
  return runs
}

function summarizeRuns(runs) {
  const meds = runs.map(r => r.median_year)
  const p10s = runs.map(r => r.early_10_year)
  const p90s = runs.map(r => r.late_90_year)
  return {
    n_runs: runs.length,
    median_year: median(meds),
    early_10_median: median(p10s),
    late_90_median: median(p90s),
    min_year: Math.min(...meds),
    max_year: Math.max(...meds),
    runs,
  }
}

async function elicitModel(model, { runsCount, mode, skipExisting }) {
  const fileSafeId = model.id.replace(/[/:]/g, '--')
  const outPath = path.join(OUT_DIR, `${fileSafeId}.json`)
  const existing = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : null
  const pacingMs = model.provider === 'gemini' || model.source ? 600 : 150
  const tempVal = model.sendTemp !== false ? 0.7 : null

  let record = existing ? { ...existing } : {
    id: model.id,
    name: model.name,
    provider: model.provider,
    tier: model.tier,
    cutoff_date: model.cutoff_date,
    cutoff_label: model.cutoff_label,
    cutoff_url: model.cutoff_url,
    queried_at: '2026-11-28',
    temperature: tempVal,
    provenance_tag: 'Model-elicited',
  }

  record.tier = model.tier
  record.cutoff_date = model.cutoff_date
  record.cutoff_label = model.cutoff_label
  record.cutoff_url = model.cutoff_url
  if (record.temperature === undefined || !existing) record.temperature = tempVal

  const wantBlind = mode === 'blind' || mode === 'both'
  const wantBriefed = mode === 'briefed' || mode === 'both'

  const hasValidBlind = Array.isArray(record.runs) && record.runs.length >= 3
  if (wantBlind && (!skipExisting || !hasValidBlind)) {
    const blindRuns = await runBatch(model, PROMPT, runsCount, pacingMs)
    if (blindRuns.length < 3) {
      throw new Error(`${model.id} blind completed only ${blindRuns.length}/${runsCount} trials`)
    }
    const summary = summarizeRuns(blindRuns)
    record = {
      ...record,
      queried_at: record.queried_at || '2026-11-28',
      temperature: tempVal,
      ...summary,
    }
    console.log(`✓ [blind]   ${model.name} (${model.cutoff_label}): median ${record.median_year} [10–90% ${record.early_10_median}–${record.late_90_median}] (${blindRuns.length} runs)`)
  } else if (hasValidBlind && skipExisting) {
    if (model.sendTemp === false) record.temperature = null
  }

  const hasValidBriefed = Boolean(record.briefed && Array.isArray(record.briefed.runs) && record.briefed.runs.length >= 3 && record.briefed.briefing_version === BRIEFING_VERSION)
  if (wantBriefed && (!skipExisting || !hasValidBriefed)) {
    if (!Array.isArray(record.runs) || record.runs.length < 3) {
      throw new Error(`${model.id} skipped briefed because blind has <3 runs`)
    }
    const briefedRuns = await runBatch(model, BRIEFED_PROMPT, runsCount, pacingMs)
    if (briefedRuns.length >= 3) {
      const bSum = summarizeRuns(briefedRuns)
      record.briefed = {
        briefing_version: BRIEFING_VERSION,
        queried_at: '2026-11-28',
        temperature: tempVal,
        ...bSum,
        delta_median_years: Number((bSum.median_year - record.median_year).toFixed(1)),
      }
      console.log(`✓ [briefed] ${model.name} (${model.cutoff_label}): ${record.median_year} → ${record.briefed.median_year} (Δ ${record.briefed.delta_median_years >= 0 ? '+' : ''}${record.briefed.delta_median_years} yrs)`)
    } else {
      console.warn(`  [warn] ${model.id} briefed completed only ${briefedRuns.length}/${runsCount} trials; keeping blind only`)
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(record, null, 2) + '\n')
  return record
}

async function runQueue(items, concurrency, fn) {
  const results = []
  let idx = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++
      try {
        results[i] = { status: 'fulfilled', value: await fn(items[i]) }
      } catch (err) {
        results[i] = { status: 'rejected', reason: err }
      }
    }
  })
  await Promise.all(workers)
  return results
}

function isModelAvailable(m) {
  if (!m.optional) return true
  if (m.source === 'github') return Boolean(process.env.GITHUB_TOKEN)
  if (m.source === 'openrouter') return Boolean(process.env.OPENROUTER_API_KEY)
  if (m.source === 'groq') return Boolean(process.env.GROQ_API_KEY)
  if (m.provider === 'openai') return Boolean(process.env.OPENAI_API_KEY)
  if (m.provider === 'xai') return Boolean(process.env.XAI_API_KEY)
  return false
}

async function main() {
  const { provider, runs, mode, skipExisting, only } = parseArgs()
  const seenNames = new Set()
  const targets = MODELS.filter(m => {
    if (only && !only.has(m.id)) return false
    if (provider !== 'all' && m.provider !== provider) return false
    if (!isModelAvailable(m)) return false
    if (!only && seenNames.has(m.name)) return false
    seenNames.add(m.name)
    return true
  })

  console.log(`Running elicitation (mode=${mode}, runs=${runs}, skipExisting=${skipExisting}) across ${targets.length} models...`)
  const byQueue = new Map()
  for (const m of targets) {
    const qKey = m.source || m.provider
    if (!byQueue.has(qKey)) byQueue.set(qKey, [])
    byQueue.get(qKey).push(m)
  }

  const allFailures = []
  await Promise.all(
    [...byQueue.entries()].map(async ([qKey, list]) => {
      const conc = qKey === 'gemini' || qKey === 'github' || qKey === 'openrouter' ? 2 : 3
      const res = await runQueue(list, conc, m => elicitModel(m, { runsCount: runs, mode, skipExisting }))
      for (const r of res) {
        if (r?.status === 'rejected') allFailures.push(r.reason?.message || String(r.reason))
      }
    }),
  )

  if (allFailures.length) {
    console.warn('\nSome models failed:')
    for (const f of allFailures) console.warn(' -', f)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
