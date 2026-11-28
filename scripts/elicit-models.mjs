import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT_DIR = path.join(ROOT, 'research/models')

export const PROMPT = [
  'Consider this exact milestone: An AI system that reliably outperforms every human across virtually all computer-based intellectual work — including software engineering, scientific research, strategic reasoning, writing, and messy open-ended judgment (excluding physical robotics).',
  'Based solely on your knowledge up to your training cutoff, give your best calibrated forecast as valid JSON with exactly four keys:',
  '`median_year` (integer calendar year where you give 50% cumulative probability),',
  '`early_10_year` (integer year for 10% cumulative probability),',
  '`late_90_year` (integer year for 90% cumulative probability), and',
  '`rationale` (one plain sentence under 30 words).',
  'Return only the JSON object, with no markdown fences.',
].join(' ')

const MODELS = [
  { id: 'claude-sonnet-4-5-20250929', name: 'Claude Sonnet 4.5', provider: 'anthropic', cutoff_date: '2025-07', cutoff_label: 'Jul 2025', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: true },
  { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', provider: 'anthropic', cutoff_date: '2025-07', cutoff_label: 'Jul 2025', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: true },
  { id: 'claude-opus-4-5-20251101', name: 'Claude Opus 4.5', provider: 'anthropic', cutoff_date: '2025-08', cutoff_label: 'Aug 2025', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: true },
  { id: 'claude-opus-4-6', name: 'Claude Opus 4.6', provider: 'anthropic', cutoff_date: '2025-05', cutoff_label: 'May 2025', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: true },
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', provider: 'anthropic', cutoff_date: '2025-08', cutoff_label: 'Aug 2025', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: true },
  { id: 'claude-opus-4-8', name: 'Claude Opus 4.8', provider: 'anthropic', cutoff_date: '2026-01', cutoff_label: 'Jan 2026', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: false },
  { id: 'claude-opus-5', name: 'Claude Opus 5', provider: 'anthropic', cutoff_date: '2026-05', cutoff_label: 'May 2026', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: false },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'anthropic', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: false },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'anthropic', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: false },
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'anthropic', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: false },
  { id: 'claude-fable-5-2', name: 'Claude Fable 5.2', provider: 'anthropic', cutoff_date: '2026-06', cutoff_label: 'Jun 2026', cutoff_url: 'https://platform.claude.com/docs/en/models/overview', sendTemp: false },
  { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash', provider: 'gemini', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/' },
  { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash-Lite', provider: 'gemini', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-3-6-flash/' },
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', provider: 'gemini', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/' },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', provider: 'gemini', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-3-6-flash/' },
  { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-3-6-flash/' },
  { id: 'gemini-3.7-flash', name: 'Gemini 3.7 Flash', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-3-6-flash/' },
  { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-3-6-flash/' },
  { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-hydrogen/' },
  // Quota-gated / optional adapters when billing/keys are enabled:
  { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro', provider: 'gemini', cutoff_date: '2025-01', cutoff_label: 'Jan 2025', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/', optional: true },
  { id: 'gemini-4-argon', name: 'Gemini 4 Argon', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/', optional: true },
  { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/', optional: true },
  { id: 'gemini-4-neon', name: 'Gemini 4 Neon', provider: 'gemini', cutoff_date: '2026-03', cutoff_label: 'Mar 2026', cutoff_url: 'https://deepmind.google/models/model-cards/gemini-4-argon/', optional: true },
  { id: 'gpt-5', name: 'GPT-5', provider: 'openai', cutoff_date: '2025-06', cutoff_label: 'Jun 2025', cutoff_url: 'https://platform.openai.com/docs/models', optional: true },
  { id: 'grok-4', name: 'Grok 4', provider: 'xai', cutoff_date: '2025-06', cutoff_label: 'Jun 2025', cutoff_url: 'https://docs.x.ai/docs/models', optional: true },
]

function parseArgs() {
  const args = process.argv.slice(2)
  let provider = 'all'
  let runs = 5
  let only = null
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--provider' && args[i + 1]) provider = args[++i]
    if (args[i] === '--runs' && args[i + 1]) runs = Number(args[++i]) || 5
    if (args[i] === '--only' && args[i + 1]) only = new Set(args[++i].split(','))
  }
  return { provider, runs, only }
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

async function callAnthropic(model) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) throw new Error('ANTHROPIC_API_KEY not set')
  const payload = {
    model: model.id,
    max_tokens: 1024,
    messages: [{ role: 'user', content: PROMPT }],
  }
  if (model.sendTemp) payload.temperature = 0.7
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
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

async function callGemini(modelId) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY not set')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${key}`
  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(20000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: PROMPT }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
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

async function callOpenAiCompatible(endpoint, key, modelId) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: modelId,
      temperature: 0.7,
      max_tokens: 300,
      messages: [{ role: 'user', content: PROMPT }],
    }),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`${modelId} HTTP ${res.status}: ${(await body).slice(0, 220)}`)
  }
  const data = await res.json()
  const txt = data.choices?.[0]?.message?.content || ''
  return extractJson(txt)
}

async function runOnce(model) {
  if (model.provider === 'anthropic') return callAnthropic(model)
  if (model.provider === 'gemini') return callGemini(model.id)
  if (model.provider === 'openai') return callOpenAiCompatible('https://api.openai.com/v1/chat/completions', process.env.OPENAI_API_KEY, model.id)
  if (model.provider === 'xai') return callOpenAiCompatible('https://api.x.ai/v1/chat/completions', process.env.XAI_API_KEY, model.id)
  throw new Error(`Unknown provider ${model.provider}`)
}

function median(nums) {
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

async function elicitModel(model, runsCount) {
  const runs = []
  for (let i = 0; i < runsCount; i++) {
    let lastErr = null
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await runOnce(model)
        runs.push({ trial: i + 1, ...res })
        lastErr = null
        break
      } catch (err) {
        lastErr = err
        if (err.message.includes('HTTP 429') || err.message.includes('HTTP 404')) break
        await new Promise(r => setTimeout(r, 1500 * Math.pow(2, attempt)))
      }
    }
    if (lastErr) {
      console.warn(`  [warn] ${model.id} trial ${i + 1} failed: ${lastErr.message}`)
      if (lastErr.message.includes('HTTP 429') || lastErr.message.includes('HTTP 404')) break
    }
  }
  if (runs.length < 3) {
    throw new Error(`${model.id} completed only ${runs.length}/${runsCount} trials`)
  }

  const meds = runs.map(r => r.median_year)
  const p10s = runs.map(r => r.early_10_year)
  const p90s = runs.map(r => r.late_90_year)

  const record = {
    id: model.id,
    name: model.name,
    provider: model.provider,
    cutoff_date: model.cutoff_date,
    cutoff_label: model.cutoff_label,
    cutoff_url: model.cutoff_url,
    queried_at: '2026-11-27',
    temperature: 0.7,
    n_runs: runs.length,
    median_year: median(meds),
    early_10_median: median(p10s),
    late_90_median: median(p90s),
    min_year: Math.min(...meds),
    max_year: Math.max(...meds),
    provenance_tag: 'Model-elicited',
    runs,
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })
  fs.writeFileSync(path.join(OUT_DIR, `${model.id}.json`), JSON.stringify(record, null, 2) + '\n')
  console.log(`✓ ${model.name} (${model.cutoff_label}): median ${record.median_year} [range ${record.min_year}–${record.max_year}, 10–90% ${record.early_10_median}–${record.late_90_median}] (${runs.length}/${runsCount} runs)`)
  return record
}

async function main() {
  const { provider, runs, only } = parseArgs()
  const targets = MODELS.filter(m => {
    if (only && !only.has(m.id)) return false
    if (provider !== 'all' && m.provider !== provider) return false
    if (m.optional) {
      if (m.provider === 'openai' && !process.env.OPENAI_API_KEY) return false
      if (m.provider === 'xai' && !process.env.XAI_API_KEY) return false
    }
    return true
  })

  console.log(`Running standardized elicitation (${runs} trials/model) across ${targets.length} models...`)
  const results = await Promise.allSettled(targets.map(m => elicitModel(m, runs)))
  const failed = results.filter(r => r.status === 'rejected')
  if (failed.length) {
    console.warn('\nSome models failed:')
    for (const f of failed) console.warn(' -', f.reason?.message || f.reason)
  }
}

main()
