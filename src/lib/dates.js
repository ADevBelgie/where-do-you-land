import { useEffect, useState } from 'react'

export const DATA_AS_OF = '2026-11-27'
export const DATA_AS_OF_LABEL = '27 November 2026'

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function daysSince(iso = DATA_AS_OF, now = Date.now()) {
  return Math.max(0, Math.floor((now - Date.parse(iso + 'T00:00:00Z')) / 86400000))
}

export function decayTier(days) {
  if (days >= 240) return 'alarm'
  if (days >= 90) return 'warn'
  return 'calm'
}

export function useDaysSince() {
  const [days, setDays] = useState(0)
  useEffect(() => { setDays(daysSince()) }, [])
  return days
}

export function formatShortDate(iso) {
  if (!iso) return ''
  const d = new Date(iso + 'T00:00:00Z')
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export function formatMonthYear(iso) {
  if (!iso) return ''
  const d = new Date(iso + 'T00:00:00Z')
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export function isoToDecimalYear(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return y + ((m - 1) + (d - 1) / 30.4375) / 12
}

export function decimalYearToLabel(year, { long = false, capPlus = 2040.5 } = {}) {
  if (year >= capPlus) return '2040+'
  const wholeYear = Math.floor(year)
  let monthIdx = Math.round((year - wholeYear) * 12)
  let y = wholeYear
  if (monthIdx >= 12) {
    monthIdx = 0
    y += 1
  }
  const names = long ? MONTHS_LONG : MONTHS_SHORT
  return `${names[monthIdx]} ${y}`
}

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
  if (val < 2027.96) {
    const mIdx = Math.max(0, Math.min(11, Math.round((val - 2027) * 12)))
    return `${MONTHS_SHORT[mIdx]} 2027`
  }
  return String(Math.round(val))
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
