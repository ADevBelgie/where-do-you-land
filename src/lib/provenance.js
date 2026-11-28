export const TAGS = {
  'Conversation-recorded': {
    key: 'conversation',
    label: 'Conversation-recorded',
    blurb: 'Timestamped forecast recorded directly in the 27 Nov 2026 session.',
  },
  Verified: {
    key: 'verified',
    label: 'Verified',
    blurb: 'Independently checked or peer-reviewed benchmark / source.',
  },
  'Vendor-reported': {
    key: 'vendor',
    label: 'Vendor-reported',
    blurb: 'Stated publicly by a lab executive, researcher at an AI company, or SEC filing.',
  },
  Estimate: {
    key: 'estimate',
    label: 'Estimate',
    blurb: 'Modelled forecast or public timeline estimate from an independent researcher or forecasting collective.',
  },
  Market: {
    key: 'market',
    label: 'Market',
    blurb: 'Live real-money or play-money prediction contract price (Kalshi, Manifold).',
  },
  'Model-elicited': {
    key: 'model',
    label: 'Model-elicited',
    blurb: 'Cutoff-only forecast elicited on 27 Nov 2026 across 4–5 independent API runs.',
  },
}

export function tagKey(tag) {
  return TAGS[tag]?.key ?? 'estimate'
}

export const SCOPES = {
  disembodied_asi: {
    key: 'disembodied_asi',
    label: 'Computer-based Cognitive Superiority / ASI',
    short: 'Computer-based ASI',
    matchesHeadline: true,
  },
  sar: {
    key: 'sar',
    label: 'Superhuman AI Researcher (SAR)',
    short: 'SAR',
    matchesHeadline: false,
  },
  powerful_ai: {
    key: 'powerful_ai',
    label: 'Powerful AI',
    short: 'Powerful AI',
    matchesHeadline: false,
  },
  internal_agi: {
    key: 'internal_agi',
    label: 'Internal Lab AGI',
    short: 'Internal AGI',
    matchesHeadline: false,
  },
  weak_agi: {
    key: 'weak_agi',
    label: 'Weak / Minimal AGI',
    short: 'Weak / Minimal AGI',
    matchesHeadline: false,
  },
  full_agi_embodied: {
    key: 'full_agi_embodied',
    label: 'Full / Embodied AGI',
    short: 'Full / Embodied',
    matchesHeadline: false,
  },
  announcement_market: {
    key: 'announcement_market',
    label: 'Announcement Market',
    short: 'Market Contract',
    matchesHeadline: false,
  },
}

export const SCOPE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'disembodied_asi', label: 'Computer-based ASI' },
  { id: 'sar_lab', label: 'SAR & Lab bars' },
  { id: 'weak_agi', label: 'Weak AGI' },
  { id: 'full_agi_embodied', label: 'Full / Embodied' },
  { id: 'announcement_market', label: 'Markets' },
]

export function matchesScopeFilter(scope, filterId) {
  if (filterId === 'all') return true
  if (filterId === 'sar_lab') {
    return scope === 'sar' || scope === 'powerful_ai' || scope === 'internal_agi'
  }
  return scope === filterId
}

export const GROUP_LABELS = {
  frontier_insiders: 'Frontier Lab Insiders',
  researchers: 'Independent Researchers',
  collectives_markets: 'Collectives & Prediction Markets',
  author: 'Session Author',
  models: 'AI Models (27 Nov 2026)',
}
