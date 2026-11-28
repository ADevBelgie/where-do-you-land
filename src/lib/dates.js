export const DATA_AS_OF = '2026-11-28'
export const DATA_AS_OF_LABEL = '28 November 2026'

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const MONTHS_2027 = MONTHS_SHORT.map((name, idx) => ({
  index: idx,
  short: name,
  label: `${name} 2027`,
  value: Number((2027 + idx / 12).toFixed(4)),
}))

export const TIMELINE_STOPS = [
  ...MONTHS_2027.map(m => ({ value: m.value, label: m.label })),
  ...Array.from({ length: 23 }, (_, i) => {
    const yr = 2028 + i
    return { value: yr, label: yr >= 2050 ? '2050+' : String(yr) }
  }),
]

export function formatTimelineValue(val) {
  if (val >= 2050) return '2050+'
  if (val < 2027) return 'Late 2026'
  if (val < 2027.96) {
    const mIdx = Math.max(0, Math.min(11, Math.round((val - 2027) * 12)))
    return `${MONTHS_SHORT[mIdx]} 2027`
  }
  return String(Math.round(val))
}

export function formatCompactYear(year) {
  if (year >= 2050) return '2050+'
  if (year < 2027) return 'Late 2026'
  if (year < 2027.96) {
    const mIdx = Math.max(0, Math.min(11, Math.round((year - 2027) * 12)))
    return `${MONTHS_SHORT[mIdx]} 2027`
  }
  if (Math.abs(year - Math.round(year)) < 0.12) return String(Math.round(year))
  const yr = Math.floor(year)
  const frac = year - yr
  if (frac >= 0.65) return `Late ${yr}`
  if (frac <= 0.35) return `Early ${yr}`
  return `Mid ${yr}`
}

export function cutoffToDecimalYear(ym) {
  if (!ym) return 2025.5
  const [yStr, mStr] = ym.split('-')
  const y = Number(yStr)
  const m = Number(mStr || 6)
  return y + (m - 0.5) / 12
}

export function nearestStopIndex(val) {
  let bestIdx = 0
  let bestDiff = Infinity
  for (let i = 0; i < TIMELINE_STOPS.length; i++) {
    const d = Math.abs(TIMELINE_STOPS[i].value - val)
    if (d < bestDiff) {
      bestDiff = d
      bestIdx = i
    }
  }
  return bestIdx
}
