import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as yaml from 'js-yaml'
import { BRIEFED_PROMPT, BRIEFING_VERSION, PROMPT as BLIND_PROMPT } from './elicit-models.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const checkOnly = process.argv.includes('--check')

const VALID_TAGS = new Set([
  'Conversation-recorded',
  'Verified',
  'Vendor-reported',
  'Estimate',
  'Market',
  'Model-elicited',
])

const VALID_SCOPES = new Set([
  'disembodied_asi',
  'sar',
  'powerful_ai',
  'internal_agi',
  'weak_agi',
  'full_agi_embodied',
  'announcement_market',
])

const VALID_GROUPS = new Set([
  'frontier_insiders',
  'researchers',
  'collectives_markets',
  'author',
])

function parseFrontmatter(raw, filename) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) {
    throw new Error(`Missing YAML frontmatter in ${filename}`)
  }
  const meta = yaml.load(match[1])
  const body = match[2].trim()
  return { meta, body }
}

function isValidUrl(u) {
  return typeof u === 'string' && (u.startsWith('https://') || u.startsWith('research/'))
}

const peopleDir = path.join(ROOT, 'research/people')
const modelsDir = path.join(ROOT, 'research/models')

const errors = []
const people = []
const models = []

// 1. Read and validate all per-person markdown files
const peopleFiles = fs.existsSync(peopleDir)
  ? fs.readdirSync(peopleDir).filter(f => f.endsWith('.md')).sort()
  : []

if (peopleFiles.length === 0) {
  errors.push('No files found in research/people/')
}

for (const file of peopleFiles) {
  const relPath = `research/people/${file}`
  const raw = fs.readFileSync(path.join(peopleDir, file), 'utf8')
  const { meta, body } = parseFrontmatter(raw, relPath)

  if (!meta?.id || !meta?.name || !meta?.affiliation) {
    errors.push(`${relPath}: missing id, name, or affiliation`)
  }
  if (!VALID_GROUPS.has(meta.group)) {
    errors.push(`${relPath}: invalid group "${meta.group}"`)
  }
  if (!VALID_SCOPES.has(meta.scope)) {
    errors.push(`${relPath}: invalid scope "${meta.scope}"`)
  }
  if (!VALID_TAGS.has(meta.provenance_tag)) {
    errors.push(`${relPath}: invalid provenance_tag "${meta.provenance_tag}"`)
  }
  if (!meta.current || typeof meta.current.year !== 'number' || !meta.current.made_date) {
    errors.push(`${relPath}: invalid current prediction object`)
  }
  if (!isValidUrl(meta.current?.source_url)) {
    errors.push(`${relPath}: invalid current.source_url "${meta.current?.source_url}"`)
  }
  if (meta.pre2020) {
    if (typeof meta.pre2020.year !== 'number' || !meta.pre2020.made_date) {
      errors.push(`${relPath}: invalid pre2020 prediction object`)
    }
    if (!isValidUrl(meta.pre2020.source_url)) {
      errors.push(`${relPath}: invalid pre2020.source_url "${meta.pre2020.source_url}"`)
    }
  }
  if (!body) {
    errors.push(`${relPath}: markdown body is empty`)
  }

  people.push({
    ...meta,
    file_path: relPath,
    notes_md: body,
  })
}

// 2. Read and validate all standardized AI model JSON files
const modelFiles = fs.existsSync(modelsDir)
  ? fs.readdirSync(modelsDir).filter(f => f.endsWith('.json')).sort()
  : []

if (modelFiles.length === 0) {
  errors.push('No .json files found in research/models/')
}

for (const file of modelFiles) {
  const relPath = `research/models/${file}`
  const m = JSON.parse(fs.readFileSync(path.join(modelsDir, file), 'utf8'))
  if (!m.id || !m.name || !m.cutoff_date || typeof m.median_year !== 'number') {
    errors.push(`${relPath}: missing required model metadata`)
  }
  if (!Array.isArray(m.runs) || m.runs.length < 3) {
    errors.push(`${relPath}: expected at least 3 runs, found ${m.runs?.length ?? 0}`)
  }
  if (!isValidUrl(m.cutoff_url)) {
    errors.push(`${relPath}: invalid cutoff_url "${m.cutoff_url}"`)
  }
  if (m.briefed) {
    if (typeof m.briefed.median_year !== 'number' || !Array.isArray(m.briefed.runs) || m.briefed.runs.length < 3) {
      errors.push(`${relPath}: invalid briefed block (expected numeric median_year and >= 3 runs)`)
    }
  }
  models.push({
    ...m,
    file_path: relPath,
  })
}

// Sort models chronologically by cutoff_date, then name
models.sort((a, b) => a.cutoff_date.localeCompare(b.cutoff_date) || a.name.localeCompare(b.name))

// Sort people by current.made_date descending, then year ascending
people.sort((a, b) => b.current.made_date.localeCompare(a.current.made_date) || a.current.year - b.current.year)

if (errors.length > 0) {
  console.error('Data validation failed:')
  for (const err of errors) console.error(`  - ${err}`)
  process.exit(1)
}

const briefedModelsCount = models.filter(m => Boolean(m.briefed)).length
const providers = [...new Set(models.map(m => m.provider))]

if (!checkOnly) {
  const outDir = path.join(ROOT, 'src/data')
  const pubDataDir = path.join(ROOT, 'public/data')
  fs.mkdirSync(outDir, { recursive: true })
  fs.mkdirSync(pubDataDir, { recursive: true })

  const protocolMd = fs.existsSync(path.join(modelsDir, 'PROTOCOL.md'))
    ? fs.readFileSync(path.join(modelsDir, 'PROTOCOL.md'), 'utf8')
    : ''

  const payload = {
    metadata: {
      title: 'Where Do You Land?',
      as_of: '2026-11-28',
      people_count: people.length,
      models_count: models.length,
      briefed_models_count: briefedModelsCount,
      providers,
      historical_shift_count: people.filter(p => Boolean(p.pre2020)).length,
      blind_prompt: BLIND_PROMPT,
      briefed_prompt: BRIEFED_PROMPT,
      briefing_version: BRIEFING_VERSION,
    },
    people,
    models,
    protocol_md: protocolMd,
  }

  fs.writeFileSync(path.join(outDir, 'site-data.json'), JSON.stringify(payload, null, 2) + '\n')
  fs.writeFileSync(path.join(pubDataDir, 'people.json'), JSON.stringify(people, null, 2) + '\n')
  fs.writeFileSync(path.join(pubDataDir, 'models.json'), JSON.stringify(models, null, 2) + '\n')
  console.log(`Built src/data/site-data.json (${people.length} people/markets, ${models.length} models, ${briefedModelsCount} context-briefed)`)
} else {
  console.log(`Data check passed (${people.length} people/markets, ${models.length} models, ${briefedModelsCount} context-briefed, 0 errors)`)
}
