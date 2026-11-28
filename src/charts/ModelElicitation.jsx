import { useId, useMemo, useState } from 'react'
import { quantile } from 'd3-array'
import { scaleLinear } from 'd3-scale'
import { area, curveMonotoneX, line } from 'd3-shape'
import { C, Figure, LegendItem, Segmented, Tooltip, svgSize, usePinnableTip } from './kit.jsx'
import { cutoffToDecimalYear, formatTimelineValue } from '../lib/dates.js'
import { TIERS, providerColor, providerName } from '../lib/provenance.js'

function medianOf(nums) {
  if (!nums.length) return 0
  const s = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

function fmtNum(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

function gaussianKde(values, grid, bandwidth) {
  if (!values.length) return grid.map(() => 0)
  const factor = 1 / (values.length * bandwidth * Math.sqrt(2 * Math.PI))
  return grid.map(g => {
    let sum = 0
    for (const v of values) {
      const z = (g - v) / bandwidth
      sum += Math.exp(-0.5 * z * z)
    }
    return sum * factor
  })
}

function renderTierShape({ shape, cx, cy, fill, stroke, hollow = false, r = 5.5 }) {
  const fillCol = hollow ? C.paper : fill
  const strokeCol = hollow ? fill : stroke
  const strokeW = hollow ? 1.8 : 1.1
  if (shape === 'diamond') {
    const d = r + 1.1
    return (
      <path
        d={`M ${cx} ${cy - d} L ${cx + d} ${cy} L ${cx} ${cy + d} L ${cx - d} ${cy} Z`}
        fill={fillCol}
        stroke={strokeCol}
        strokeWidth={strokeW}
      />
    )
  }
  if (shape === 'square') {
    const s = r * 1.65
    return (
      <rect
        x={cx - s / 2}
        y={cy - s / 2}
        width={s}
        height={s}
        rx={2}
        fill={fillCol}
        stroke={strokeCol}
        strokeWidth={strokeW}
      />
    )
  }
  return <circle cx={cx} cy={cy} r={r} fill={fillCol} stroke={strokeCol} strokeWidth={strokeW} />
}

function computeDodgeOffsets(points, yPixelFn, step = 11) {
  const byCutoff = new Map()
  for (const pt of points) {
    if (!byCutoff.has(pt.cutoff_date)) byCutoff.set(pt.cutoff_date, [])
    byCutoff.get(pt.cutoff_date).push(pt)
  }
  const offsets = new Map()
  for (const list of byCutoff.values()) {
    list.sort((a, b) => yPixelFn(a) - yPixelFn(b) || a.name.localeCompare(b.name))
    const placed = []
    for (const item of list) {
      const py = yPixelFn(item)
      let dx = 0
      const candidates = [0, -step, step, -step * 2, step * 2, -step * 3, step * 3]
      for (const cand of candidates) {
        const clash = placed.some(p => Math.abs(p.dx - cand) < step * 0.9 && Math.abs(p.py - py) < 13)
        if (!clash) {
          dx = cand
          break
        }
      }
      placed.push({ dx, py })
      offsets.set(item.id, dx)
    }
  }
  return offsets
}

const COHORT_BUCKETS = [
  { id: '2025-q1', label: 'Jan 2025', test: d => d <= '2025-03' },
  { id: '2025-mid', label: 'May–Aug 2025', test: d => d > '2025-03' && d <= '2025-10' },
  { id: '2026-jan', label: 'Jan 2026', test: d => d > '2025-10' && d <= '2026-01' },
  { id: '2026-spring', label: 'Mar–May 2026', test: d => d > '2026-01' && d <= '2026-05' },
  { id: '2026-jun', label: 'Jun 2026', test: d => d > '2026-05' },
]

export default function ModelElicitation({ models, people = [], metadata, userYear, userRange, skipped, onJumpFile }) {
  const [labFilter, setLabFilter] = useState('all')
  const [yMode, setYMode] = useState('calendar') // 'calendar' | 'horizon'
  const [showWhiskers, setShowWhiskers] = useState(false)
  const [shiftView, setShiftView] = useState('cutoff') // 'cutoff' | 'sorted'

  const tipA = usePinnableTip({ focusOnKeyPin: true })
  const tipB = usePinnableTip({ focusOnKeyPin: true })
  const clipAId = useId()
  const clipBId = useId()

  const providers = useMemo(() => {
    const counts = {}
    for (const m of models) counts[m.provider] = (counts[m.provider] || 0) + 1
    return Object.entries(counts).map(([id, count]) => ({ id, name: providerName(id), count }))
  }, [models])

  const filteredModels = useMemo(() => {
    return labFilter === 'all' ? models : models.filter(m => m.provider === labFilter)
  }, [models, labFilter])

  const briefedModels = useMemo(() => {
    return filteredModels.filter(m => Boolean(m.briefed))
  }, [filteredModels])

  const externalHumanYears = useMemo(() => {
    return people.filter(p => p.group !== 'author').map(p => p.current.year)
  }, [people])

  const humanMedian = useMemo(() => medianOf(externalHumanYears), [externalHumanYears])

  const kpis = useMemo(() => {
    const allBriefed = models.filter(m => Boolean(m.briefed))
    const blindSorted = models.map(m => m.median_year).sort((a, b) => a - b)
    const briefedSorted = allBriefed.map(m => m.briefed.median_year).sort((a, b) => a - b)
    const deltas = allBriefed.map(m => m.briefed.median_year - m.median_year)
    const blindIqr = (quantile(blindSorted, 0.75) ?? 0) - (quantile(blindSorted, 0.25) ?? 0)
    const briefedIqr = (quantile(briefedSorted, 0.75) ?? 0) - (quantile(briefedSorted, 0.25) ?? 0)
    const pctCompress = blindIqr > 0 ? Math.round(((blindIqr - briefedIqr) / blindIqr) * 100) : 0
    return {
      blindMed: quantile(blindSorted, 0.5) ?? 0,
      blindQ25: quantile(blindSorted, 0.25) ?? 0,
      blindQ75: quantile(blindSorted, 0.75) ?? 0,
      briefedMed: quantile(briefedSorted, 0.5) ?? 0,
      briefedQ25: quantile(briefedSorted, 0.25) ?? 0,
      briefedQ75: quantile(briefedSorted, 0.75) ?? 0,
      medDelta: medianOf(deltas),
      earlierCount: deltas.filter(d => d < 0).length,
      totalBriefed: allBriefed.length,
      blindIqr,
      briefedIqr,
      pctCompress,
    }
  }, [models])

  const renderGraphA = width => {
    const w = Math.max(300, width)
    const showMarginal = w >= 560
    const stripW = showMarginal ? 92 : 0
    const leftPad = 48
    const rightPad = showMarginal ? stripW + 26 : 22
    const x0 = leftPad
    const x1 = w - rightPad
    const topPad = 24
    const plotH = w < 520 ? 310 : 350
    const bottomPad = 36
    const height = topPad + plotH + bottomPad
    const yBottom = topPad + plotH

    const cutoffYears = models.map(m => cutoffToDecimalYear(m.cutoff_date))
    const xMinDomain = Math.min(2024.85, Math.min(...cutoffYears) - 0.18)
    const xMaxDomain = Math.max(2026.62, Math.max(...cutoffYears) + 0.16)
    const xScale = scaleLinear().domain([xMinDomain, xMaxDomain]).range([x0, x1])

    const valOf = m => (yMode === 'calendar' ? m.median_year : m.median_year - cutoffToDecimalYear(m.cutoff_date))
    const p10Of = m => (yMode === 'calendar' ? m.early_10_median : m.early_10_median - cutoffToDecimalYear(m.cutoff_date))
    const p90Of = m => (yMode === 'calendar' ? m.late_90_median : m.late_90_median - cutoffToDecimalYear(m.cutoff_date))

    const yMinDomain = yMode === 'calendar' ? 2026 : 0
    const yMaxDomain = yMode === 'calendar'
      ? (showWhiskers ? 2075 : 2048)
      : (showWhiskers ? 50 : 23)
    const yScale = scaleLinear().domain([yMinDomain, yMaxDomain]).range([yBottom, topPad]).clamp(true)

    const enriched = filteredModels.map(m => ({
      ...m,
      cutoffDec: cutoffToDecimalYear(m.cutoff_date),
      yVal: valOf(m),
      p10Val: p10Of(m),
      p90Val: p90Of(m),
    }))

    const dodges = computeDodgeOffsets(enriched, m => yScale(m.yVal), 12)

    // Cohort IQR ribbon + median trend
    const cohortStats = COHORT_BUCKETS.map(b => {
      const items = enriched.filter(m => b.test(m.cutoff_date))
      if (items.length < 2) return null
      const ys = items.map(m => m.yVal).sort((a, b) => a - b)
      const xs = items.map(m => m.cutoffDec)
      return {
        x: xs.reduce((s, v) => s + v, 0) / xs.length,
        q25: quantile(ys, 0.25),
        q50: quantile(ys, 0.5),
        q75: quantile(ys, 0.75),
      }
    }).filter(Boolean)

    const areaPath = cohortStats.length >= 2
      ? area()
          .x(d => xScale(d.x))
          .y0(d => yScale(d.q75))
          .y1(d => yScale(d.q25))
          .curve(curveMonotoneX)(cohortStats)
      : null

    const medPath = cohortStats.length >= 2
      ? line()
          .x(d => xScale(d.x))
          .y(d => yScale(d.q50))
          .curve(curveMonotoneX)(cohortStats)
      : null

    const xTicks = [
      { v: cutoffToDecimalYear('2025-01'), label: 'Jan 25' },
      { v: cutoffToDecimalYear('2025-05'), label: 'May 25' },
      { v: cutoffToDecimalYear('2025-09'), label: 'Sep 25' },
      { v: cutoffToDecimalYear('2026-01'), label: 'Jan 26' },
      { v: cutoffToDecimalYear('2026-05'), label: 'May 26' },
    ].filter(t => t.v >= xMinDomain && t.v <= xMaxDomain)

    const yTicks = yMode === 'calendar'
      ? (showWhiskers ? [2027, 2035, 2045, 2055, 2065, 2075] : [2027, 2030, 2035, 2040, 2045])
      : (showWhiskers ? [0, 10, 20, 30, 40, 50] : [0, 5, 10, 15, 20])

    // Marginal KDE strip on the right
    let modelKdePath = null
    let humanKdePath = null
    const stripX0 = x1 + 16
    const stripX1 = stripX0 + stripW - 18
    if (showMarginal) {
      const grid = Array.from({ length: 48 }, (_, i) => yMinDomain + ((yMaxDomain - yMinDomain) * i) / 47)
      const bw = (yMaxDomain - yMinDomain) * 0.08
      const mDens = gaussianKde(enriched.map(m => m.yVal), grid, bw)
      const hVals = yMode === 'calendar' ? externalHumanYears.map(v => Math.min(yMaxDomain, v)) : []
      const hDens = yMode === 'calendar' ? gaussianKde(hVals, grid, bw) : grid.map(() => 0)
      const maxD = Math.max(0.001, ...mDens, ...hDens)
      const sx = d => stripX0 + (d / maxD) * (stripX1 - stripX0)
      modelKdePath = area()
        .x0(stripX0)
        .x1((_, i) => sx(mDens[i]))
        .y(g => yScale(g))
        .curve(curveMonotoneX)(grid)
      if (yMode === 'calendar') {
        humanKdePath = area()
          .x0(stripX0)
          .x1((_, i) => sx(hDens[i]))
          .y(g => yScale(g))
          .curve(curveMonotoneX)(grid)
      }
    }

    const act = tipA.datum
    const userLabel = formatTimelineValue(userYear)

    return (
      <>
        <svg {...svgSize(w, height)} role="group" aria-label="2D distribution of AI model forecasts by knowledge cutoff date">
          <defs>
            <clipPath id={clipAId}>
              <rect x={x0} y={topPad - 4} width={Math.max(40, x1 - x0)} height={plotH + 8} />
            </clipPath>
          </defs>

          {/* Y grid & labels */}
          {yTicks.map(t => (
            <g key={t} aria-hidden="true">
              <line x1={x0} x2={showMarginal ? stripX1 : x1} y1={yScale(t)} y2={yScale(t)} stroke={C.grid} />
              <text x={x0 - 8} y={yScale(t) + 3.5} fontSize={10.5} fill={C.ink3} textAnchor="end" fontFamily="var(--font-mono)">
                {yMode === 'horizon' ? `+${t}y` : t}
              </text>
            </g>
          ))}

          {/* X grid & cutoff labels */}
          {xTicks.map(t => (
            <g key={t.label} aria-hidden="true">
              <line x1={xScale(t.v)} x2={xScale(t.v)} y1={topPad} y2={yBottom} stroke={C.grid} strokeDasharray="2 3" />
              <text x={xScale(t.v)} y={yBottom + 16} fontSize={10.5} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">
                {t.label}
              </text>
            </g>
          ))}
          <text x={(x0 + x1) / 2} y={yBottom + 31} fontSize={10} fill={C.ink3} textAnchor="middle">
            Model Knowledge Cutoff Date
          </text>

          <line x1={x0} x2={x1} y1={yBottom} y2={yBottom} stroke={C.rule} />
          <line x1={x0} x2={x0} y1={topPad} y2={yBottom} stroke={C.rule} />

          {/* Diagonal horizon reference lines in calendar mode */}
          {yMode === 'calendar' && (
            <g clipPath={`url(#${clipAId})`} aria-hidden="true">
              {[5, 10].map(offset => {
                const yStart = xMinDomain + offset
                const yEnd = xMaxDomain + offset
                return (
                  <g key={offset}>
                    <line
                      x1={xScale(xMinDomain)}
                      y1={yScale(yStart)}
                      x2={xScale(xMaxDomain)}
                      y2={yScale(yEnd)}
                      stroke={C.rule}
                      strokeWidth={1}
                      strokeDasharray="3 4"
                    />
                    {w >= 540 && (
                      <text
                        x={x1 - 4}
                        y={yScale(yEnd) - 4}
                        fontSize={9.5}
                        fill={C.ink3}
                        textAnchor="end"
                        fontFamily="var(--font-mono)"
                      >
                        +{offset}y from cutoff
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
          )}

          {/* Cohort IQR ribbon & median trend */}
          {areaPath && (
            <path d={areaPath} fill={C.model} opacity={0.11} clipPath={`url(#${clipAId})`} aria-hidden="true" />
          )}
          {medPath && (
            <path
              d={medPath}
              fill="none"
              stroke={C.ink2}
              strokeWidth={1.6}
              strokeDasharray="5 4"
              opacity={0.7}
              clipPath={`url(#${clipAId})`}
              aria-hidden="true"
            />
          )}

          {/* Reference lines: Human median & User prediction (in calendar mode) */}
          {yMode === 'calendar' && (
            <g aria-hidden="true">
              <line x1={x0} x2={showMarginal ? stripX1 : x1} y1={yScale(humanMedian)} y2={yScale(humanMedian)} stroke={C.ink3} strokeWidth={1.2} strokeDasharray="2 3" />
              {w >= 540 && (
                <text x={x0 + 6} y={yScale(humanMedian) - 5} fontSize={9.5} fill={C.ink3} fontFamily="var(--font-mono)">
                  Humans &amp; markets ({fmtNum(humanMedian)})
                </text>
              )}

              {!skipped && (
                <>
                  {userRange?.enabled && (
                    <rect
                      x={x0}
                      y={yScale(Math.min(yMaxDomain, userRange.high))}
                      width={x1 - x0}
                      height={Math.max(2, yScale(userRange.low) - yScale(Math.min(yMaxDomain, userRange.high)))}
                      fill={C.accentSoft}
                      opacity={0.28}
                    />
                  )}
                  <line
                    x1={x0}
                    x2={showMarginal ? stripX1 : x1}
                    y1={yScale(userYear)}
                    y2={yScale(userYear)}
                    stroke={C.accent}
                    strokeWidth={1.6}
                    strokeDasharray="5 3"
                    opacity={0.85}
                  />
                  {w >= 540 && (
                    <text x={x1 - 4} y={yScale(userYear) - 5} fontSize={10} fontWeight={700} fill={C.accent} textAnchor="end" fontFamily="var(--font-mono)">
                      You ({userLabel})
                    </text>
                  )}
                </>
              )}
            </g>
          )}

          {/* 10-90% whiskers rendered behind dots (non-interactive so tall tails never occlude neighboring dots) */}
          <g aria-hidden="true">
            {enriched.map(m => {
              const col = providerColor(m.provider)
              const cx = xScale(m.cutoffDec) + (dodges.get(m.id) || 0)
              const y10 = yScale(m.p10Val)
              const y90 = yScale(m.p90Val)
              const isActive = tipA.active === m.id
              const whiskerOp = isActive ? 0.85 : showWhiskers ? 0.36 : 0.12
              const clippedTop = m.p90Val > yMaxDomain
              return (
                <g key={`w-${m.id}`}>
                  <line
                    x1={cx}
                    x2={cx}
                    y1={y10}
                    y2={y90}
                    stroke={col}
                    strokeWidth={isActive ? 2.8 : 2}
                    opacity={whiskerOp}
                    strokeLinecap="round"
                  />
                  {(showWhiskers || isActive) && clippedTop && (
                    <text x={cx} y={topPad - 4} fontSize={9} fill={col} textAnchor="middle" fontFamily="var(--font-mono)">
                      ↑{m.late_90_median}
                    </text>
                  )}
                </g>
              )
            })}
          </g>

          {/* Interactive model scatter points */}
          {enriched.map(m => {
            const col = providerColor(m.provider)
            const cx = xScale(m.cutoffDec) + (dodges.get(m.id) || 0)
            const cy = yScale(m.yVal)
            const isActive = tipA.active === m.id
            const shape = TIERS[m.tier]?.shape ?? 'circle'

            return (
              <g
                key={m.id}
                {...tipA.bind(m.id, { m, cx, cy }, { label: `${m.name} forecast` })}
                style={{ cursor: 'pointer' }}
                aria-label={`${m.name}, cutoff ${m.cutoff_label}: median ${m.median_year}, 10 to 90% ${m.early_10_median} to ${m.late_90_median}`}
              >
                {isActive && (
                  <circle cx={cx} cy={cy} r={11} fill={col} opacity={0.18} />
                )}
                {renderTierShape({ shape, cx, cy, fill: col, stroke: C.paper, r: isActive ? 6.8 : 5.5 })}
                {/* Larger invisible hit target */}
                <circle cx={cx} cy={cy} r={11} fill="transparent" />
              </g>
            )
          })}

          {/* Right marginal density strip */}
          {showMarginal && (
            <g aria-hidden="true">
              <line x1={stripX0} x2={stripX0} y1={topPad} y2={yBottom} stroke={C.rule} />
              <text x={stripX0} y={topPad - 8} fontSize={9.5} fill={C.ink3} fontFamily="var(--font-mono)">
                {yMode === 'calendar' ? 'Distribution' : 'Spread'}
              </text>
              {humanKdePath && (
                <path d={humanKdePath} fill={C.ink3} fillOpacity={0.18} stroke={C.ink2} strokeWidth={1.2} />
              )}
              {modelKdePath && (
                <path d={modelKdePath} fill={C.model} fillOpacity={0.28} stroke={C.model} strokeWidth={1.6} />
              )}
              {yMode === 'calendar' && !skipped && (
                <path
                  d={`M ${stripX0 + 4} ${yScale(userYear) - 5} L ${stripX0 + 9} ${yScale(userYear)} L ${stripX0 + 4} ${yScale(userYear) + 5} L ${stripX0 - 1} ${yScale(userYear)} Z`}
                  fill={C.accent}
                />
              )}
            </g>
          )}
        </svg>

        {act && (
          <Tooltip x={act.cx} y={act.cy} width={w} {...tipA.tipProps}>
            <span className="tip-line">
              <strong>{act.m.name}</strong> · <span className="tip-muted">{providerName(act.m.provider)} · {TIERS[act.m.tier]?.short ?? 'Model'} · Cutoff {act.m.cutoff_label}</span>
            </span>
            <span className="tip-line">
              <strong>Blind Median ({act.m.n_runs} trials):</strong> {act.m.median_year} <span className="tip-muted">(trials {act.m.min_year}–{act.m.max_year})</span>
            </span>
            <span className="tip-line">
              <strong>Calibrated 10%–90%:</strong> {act.m.early_10_median} – {act.m.late_90_median}
            </span>
            <span className="tip-line tip-muted">
              “{act.m.runs[0]?.rationale}”
            </span>
            <span className="tip-line" style={{ marginTop: '0.3rem', display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
              <a href={act.m.cutoff_url} target="_blank" rel="noopener noreferrer">Cutoff docs ↗</a>
              <button
                type="button"
                className="linklike"
                style={{ fontSize: '0.76rem' }}
                onClick={() => { tipA.clear(); onJumpFile(`model-${act.m.id}`) }}
              >
                Open model file →
              </button>
            </span>
          </Tooltip>
        )}
      </>
    )
  }

  const renderGraphB = width => {
    const w = Math.max(300, width)
    const act = tipB.datum
    const userLabel = formatTimelineValue(userYear)

    if (shiftView === 'sorted') {
      const sorted = [...briefedModels].sort(
        (a, b) => (a.briefed.median_year - a.median_year) - (b.briefed.median_year - b.median_year) || a.briefed.median_year - b.briefed.median_year,
      )
      const stacked = w < 640
      const labelW = stacked ? 0 : 215
      const x0 = labelW + 14
      const x1 = w - 22
      const x = scaleLinear().domain([2026.5, 2046.5]).range([x0, x1]).clamp(true)

      const topAxisY = 30
      const rowH = stacked ? 48 : 30
      let y = topAxisY + 8
      const items = sorted.map(m => {
        const top = y
        y += rowH
        return { m, top, cy: top + (stacked ? 30 : 15) }
      })
      const axisY = y + 6
      const height = axisY + 28
      const ticks = [2027, 2030, 2035, 2040, 2045]

      return (
        <>
          <svg {...svgSize(w, height)} role="group" aria-label="Models sorted by how much their forecast shifted after Nov 2026 briefing">
            <defs>
              {!stacked && (
                <clipPath id={clipBId}>
                  <rect x={0} y={0} width={labelW - 6} height={height} />
                </clipPath>
              )}
            </defs>

            {ticks.map(t => (
              <g key={t} aria-hidden="true">
                <text x={x(t)} y={23} fontSize={10.5} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">{t}</text>
                <line x1={x(t)} x2={x(t)} y1={topAxisY} y2={axisY} stroke={C.grid} />
                <text x={x(t)} y={axisY + 16} fontSize={10.5} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">{t}</text>
              </g>
            ))}
            <line x1={x0} x2={x1} y1={topAxisY} y2={topAxisY} stroke={C.rule} />
            <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke={C.rule} />

            {!skipped && (
              <g aria-hidden="true">
                {!stacked && (
                  <line x1={x(userYear)} x2={x(userYear)} y1={topAxisY} y2={axisY} stroke={C.accent} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.72} />
                )}
                <text x={Math.max(x0 + 36, Math.min(x1 - 36, x(userYear)))} y={11} fontSize={10} fontWeight={700} fill={C.accent} textAnchor="middle" fontFamily="var(--font-mono)">
                  You ({userLabel})
                </text>
              </g>
            )}

            {items.map(({ m, top, cy }) => {
              const col = providerColor(m.provider)
              const xBlind = x(m.median_year)
              const xBrief = x(m.briefed.median_year)
              const delta = m.briefed.median_year - m.median_year
              const deltaLabel = `${delta > 0 ? '+' : ''}${fmtNum(delta)}y`
              const isActive = tipB.active === m.id

              return (
                <g
                  key={m.id}
                  {...tipB.bind(m.id, { m, cx: xBrief, cy }, { label: `${m.name} context shift` })}
                  style={{ cursor: 'pointer' }}
                >
                  <rect x={0} y={top + 1} width={w} height={rowH - 2} rx={4} fill={isActive ? C.grid : 'transparent'} fillOpacity={isActive ? 0.65 : 0} />
                  {stacked && !skipped && (
                    <line x1={x(userYear)} x2={x(userYear)} y1={cy - 9} y2={cy + 9} stroke={C.accent} strokeWidth={1.5} strokeDasharray="3 2" opacity={0.72} />
                  )}
                  <g clipPath={!stacked ? `url(#${clipBId})` : undefined}>
                    <text x={4} y={stacked ? top + 14 : cy + 4} fontSize={11.5} fontWeight={600} fill={C.ink}>
                      {m.name}
                      <tspan dx={5} fontSize={10} fontWeight={600} fill={delta < 0 ? C.accent : C.ink3} fontFamily="var(--font-mono)">
                        {deltaLabel}
                      </tspan>
                    </text>
                  </g>
                  <line x1={xBlind} x2={xBrief} y1={cy} y2={cy} stroke={col} strokeWidth={2.2} opacity={0.85} />
                  <circle cx={xBlind} cy={cy} r={4.6} fill={C.paper} stroke={col} strokeWidth={1.7} />
                  <circle cx={xBrief} cy={cy} r={5.4} fill={col} stroke={C.paper} strokeWidth={1} />
                  {!stacked && (
                    <text
                      x={x1 - xBlind < 55 ? Math.min(xBrief, xBlind) - 8 : Math.max(xBrief, xBlind) + 8}
                      y={cy + 3.5}
                      fontSize={9.5}
                      fill={C.ink2}
                      textAnchor={x1 - xBlind < 55 ? 'end' : 'start'}
                      fontFamily="var(--font-mono)"
                    >
                      {m.median_year}→{m.briefed.median_year}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>

          {act && (
            <Tooltip x={Math.min(act.cx, w - 40)} y={act.cy} width={w} {...tipB.tipProps}>
              <span className="tip-line">
                <strong>{act.m.name}</strong> · <span className="tip-muted">Cutoff {act.m.cutoff_label}</span>
              </span>
              <span className="tip-line">
                <strong>Blind → Briefed:</strong> {act.m.median_year} → {act.m.briefed.median_year} ({act.m.briefed.delta_median_years >= 0 ? '+' : ''}{act.m.briefed.delta_median_years} yrs)
              </span>
              <span className="tip-line tip-muted">
                10–90%: {act.m.early_10_median}–{act.m.late_90_median} → {act.m.briefed.early_10_median}–{act.m.briefed.late_90_median}
              </span>
              <span className="tip-line tip-muted"><strong>Blind:</strong> “{act.m.runs[0]?.rationale}”</span>
              <span className="tip-line tip-muted"><strong>Briefed:</strong> “{act.m.briefed.runs[0]?.rationale}”</span>
            </Tooltip>
          )}
        </>
      )
    }

    // Default: Vertical Shift Arrows by Cutoff Date
    const compact = w < 560
    const leftPad = 48
    const rightPad = compact ? 18 : 24
    const x0 = leftPad
    const x1 = w - rightPad
    const topPad = 24
    const plotH = compact ? 290 : 330
    const bottomPad = 36
    const height = topPad + plotH + bottomPad
    const yBottom = topPad + plotH

    const cutoffYears = models.map(m => cutoffToDecimalYear(m.cutoff_date))
    const xMinDomain = Math.min(2024.85, Math.min(...cutoffYears) - 0.18)
    const xMaxDomain = Math.max(2026.62, Math.max(...cutoffYears) + 0.16)
    const xScale = scaleLinear().domain([xMinDomain, xMaxDomain]).range([x0, x1])
    const yScale = scaleLinear().domain([2026, 2046]).range([yBottom, topPad]).clamp(true)

    const dodges = computeDodgeOffsets(
      briefedModels.map(m => ({ ...m, cutoffDec: cutoffToDecimalYear(m.cutoff_date) })),
      m => yScale((m.median_year + m.briefed.median_year) / 2),
      13,
    )

    const xTicks = [
      { v: cutoffToDecimalYear('2025-01'), label: 'Jan 25' },
      { v: cutoffToDecimalYear('2025-05'), label: 'May 25' },
      { v: cutoffToDecimalYear('2025-09'), label: 'Sep 25' },
      { v: cutoffToDecimalYear('2026-01'), label: 'Jan 26' },
      { v: cutoffToDecimalYear('2026-05'), label: 'May 26' },
    ].filter(t => t.v >= xMinDomain && t.v <= xMaxDomain)
    const yTicks = [2027, 2030, 2035, 2040, 2045]

    return (
      <>
        <svg {...svgSize(w, height)} role="group" aria-label="Change in model medians from blind cutoff-only to Nov 2026 empirical briefing">
          {yTicks.map(t => (
            <g key={t} aria-hidden="true">
              <line x1={x0} x2={x1} y1={yScale(t)} y2={yScale(t)} stroke={C.grid} />
              <text x={x0 - 8} y={yScale(t) + 3.5} fontSize={10.5} fill={C.ink3} textAnchor="end" fontFamily="var(--font-mono)">{t}</text>
            </g>
          ))}
          {xTicks.map(t => (
            <g key={t.label} aria-hidden="true">
              <line x1={xScale(t.v)} x2={xScale(t.v)} y1={topPad} y2={yBottom} stroke={C.grid} strokeDasharray="2 3" />
              <text x={xScale(t.v)} y={yBottom + 16} fontSize={10.5} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">{t.label}</text>
            </g>
          ))}
          <text x={(x0 + x1) / 2} y={yBottom + 31} fontSize={10} fill={C.ink3} textAnchor="middle">
            Model Knowledge Cutoff Date
          </text>
          <line x1={x0} x2={x1} y1={yBottom} y2={yBottom} stroke={C.rule} />
          <line x1={x0} x2={x0} y1={topPad} y2={yBottom} stroke={C.rule} />

          {/* Post-briefing IQR band */}
          <rect
            x={x0}
            y={yScale(kpis.briefedQ75)}
            width={x1 - x0}
            height={Math.max(2, yScale(kpis.briefedQ25) - yScale(kpis.briefedQ75))}
            fill={C.model}
            opacity={0.11}
            aria-hidden="true"
          />

          <line x1={x0} x2={x1} y1={yScale(humanMedian)} y2={yScale(humanMedian)} stroke={C.ink3} strokeWidth={1.2} strokeDasharray="2 3" aria-hidden="true" />
          {!compact && (
            <text x={x1 - 4} y={yScale(humanMedian) + 12} fontSize={9.5} fill={C.ink3} textAnchor="end" fontFamily="var(--font-mono)" aria-hidden="true">
              Humans &amp; markets ({fmtNum(humanMedian)})
            </text>
          )}

          {!skipped && (
            <g aria-hidden="true">
              <line x1={x0} x2={x1} y1={yScale(userYear)} y2={yScale(userYear)} stroke={C.accent} strokeWidth={1.6} strokeDasharray="5 3" opacity={0.85} />
              {!compact && (
                <text x={x0 + 6} y={yScale(userYear) - 5} fontSize={10} fontWeight={700} fill={C.accent} textAnchor="start" fontFamily="var(--font-mono)">
                  You ({userLabel})
                </text>
              )}
            </g>
          )}

          {briefedModels.map(m => {
            const col = providerColor(m.provider)
            const cx = xScale(cutoffToDecimalYear(m.cutoff_date)) + (dodges.get(m.id) || 0)
            const yBlind = yScale(m.median_year)
            const yBrief = yScale(m.briefed.median_year)
            const dir = yBrief > yBlind ? 1 : -1
            const isActive = tipB.active === m.id
            const shape = TIERS[m.tier]?.shape ?? 'circle'

            return (
              <g
                key={m.id}
                {...tipB.bind(m.id, { m, cx, cy: yBrief }, { label: `${m.name} context shift` })}
                style={{ cursor: 'pointer' }}
                aria-label={`${m.name} (${m.cutoff_label}): ${m.median_year} blind to ${m.briefed.median_year} briefed`}
              >
                <line
                  x1={cx}
                  x2={cx}
                  y1={yBlind}
                  y2={yBrief - dir * 6}
                  stroke={col}
                  strokeWidth={isActive ? 2.6 : 1.8}
                  opacity={isActive ? 1 : 0.78}
                />
                {Math.abs(yBrief - yBlind) > 12 && (
                  <path
                    d={`M ${cx - 3.5} ${yBrief - dir * 10} L ${cx} ${yBrief - dir * 5} L ${cx + 3.5} ${yBrief - dir * 10}`}
                    fill="none"
                    stroke={col}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {renderTierShape({ shape, cx, cy: yBlind, fill: col, stroke: C.paper, hollow: true, r: 4.5 })}
                {renderTierShape({ shape, cx, cy: yBrief, fill: col, stroke: C.paper, hollow: false, r: isActive ? 6.5 : 5.2 })}
                <rect x={cx - 8} y={Math.min(yBlind, yBrief) - 8} width={16} height={Math.abs(yBrief - yBlind) + 16} fill="transparent" />
              </g>
            )
          })}
        </svg>

        {act && (
          <Tooltip x={act.cx} y={act.cy} width={w} {...tipB.tipProps}>
            <span className="tip-line">
              <strong>{act.m.name}</strong> · <span className="tip-muted">{providerName(act.m.provider)} · Cutoff {act.m.cutoff_label}</span>
            </span>
            <span className="tip-line">
              <strong>Blind → Nov 2026 Briefed:</strong> {act.m.median_year} → {act.m.briefed.median_year} ({act.m.briefed.delta_median_years >= 0 ? '+' : ''}{act.m.briefed.delta_median_years} yrs)
            </span>
            <span className="tip-line tip-muted">
              10–90%: {act.m.early_10_median}–{act.m.late_90_median} → {act.m.briefed.early_10_median}–{act.m.briefed.late_90_median}
            </span>
            <span className="tip-line tip-muted"><strong>Blind:</strong> “{act.m.runs[0]?.rationale}”</span>
            <span className="tip-line tip-muted"><strong>Briefed:</strong> “{act.m.briefed.runs[0]?.rationale}”</span>
            <span className="tip-line" style={{ marginTop: '0.25rem' }}>
              <button
                type="button"
                className="linklike"
                style={{ fontSize: '0.76rem' }}
                onClick={() => { tipB.clear(); onJumpFile(`model-${act.m.id}`) }}
              >
                Open model file →
              </button>
            </span>
          </Tooltip>
        )}
      </>
    )
  }

  return (
    <section className="section" id="models" aria-labelledby="models-heading">
      <span className="section__num" aria-hidden="true">04</span>
      <h2 id="models-heading" className="section__title">AI model forecasts: cutoff distribution &amp; context shift</h2>
      <p className="section__lead">
        {models.length} models across {new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(providers.map(p => p.name))} (cutoffs spanning {models[0]?.cutoff_label}–{models[models.length - 1]?.cutoff_label}), queried under two standardized conditions: blind cutoff-only, and given a balanced empirical summary of Nov 2026 breakthroughs and bottlenecks.
      </p>

      <div className="model-summary-strip" aria-label="AI model cohort summary">
        <div className="model-kpi">
          <p className="model-kpi__label">Blind Cutoff-Only Median</p>
          <p className="model-kpi__val">{fmtNum(kpis.blindMed)}</p>
          <p className="model-kpi__sub">IQR {fmtNum(kpis.blindQ25)}–{fmtNum(kpis.blindQ75)} ({models.length} models)</p>
        </div>
        <div className="model-kpi">
          <p className="model-kpi__label">With Nov 2026 Context</p>
          <p className="model-kpi__val" style={{ color: 'var(--accent-ink)' }}>{fmtNum(kpis.briefedMed)}</p>
          <p className="model-kpi__sub">IQR {fmtNum(kpis.briefedQ25)}–{fmtNum(kpis.briefedQ75)} ({kpis.totalBriefed} models)</p>
        </div>
        <div className="model-kpi">
          <p className="model-kpi__label">Median Shift &amp; Convergence</p>
          <p className="model-kpi__val">{kpis.medDelta >= 0 ? '+' : ''}{fmtNum(kpis.medDelta)} yrs</p>
          <p className="model-kpi__sub">{kpis.earlierCount}/{kpis.totalBriefed} pulled earlier · IQR {kpis.pctCompress}% tighter</p>
        </div>
      </div>

      <div className="section-filter-bar" role="group" aria-label="Filter both charts by lab">
        <span className="section-filter-bar__label">Filter both charts by lab:</span>
        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill${labFilter === 'all' ? ' is-active' : ''}`}
            aria-pressed={labFilter === 'all'}
            onClick={() => { tipA.clear(); tipB.clear(); setLabFilter('all') }}
          >
            All ({models.length})
          </button>
          {providers.map(p => (
            <button
              key={p.id}
              type="button"
              className={`filter-pill${labFilter === p.id ? ' is-active' : ''}`}
              aria-pressed={labFilter === p.id}
              onClick={() => { tipA.clear(); tipB.clear(); setLabFilter(p.id) }}
            >
              {p.name} ({p.count})
            </button>
          ))}
        </div>
      </div>

      {/* Graph 4A */}
      <Figure
        id="model-cutoff-dist"
        title="A. Blind forecasts by knowledge cutoff date (zero priming)"
        subtitle="Each mark is a model’s 4–5 trial median; dashed curve + band track the cohort median and IQR. Hover or click any model for its 10–90% interval."
        controls={
          <>
            <Segmented
              label="Vertical axis metric"
              value={yMode}
              onChange={v => { tipA.clear(); setYMode(v) }}
              options={[
                { value: 'calendar', label: 'Calendar Year' },
                { value: 'horizon', label: 'Years After Cutoff' },
              ]}
            />
            <button
              type="button"
              className={`filter-pill${showWhiskers ? ' is-active' : ''}`}
              aria-pressed={showWhiskers}
              onClick={() => setShowWhiskers(s => !s)}
            >
              {showWhiskers ? 'Hide 10%–90% tails' : 'Show 10%–90% tails'}
            </button>
          </>
        }
        legend={
          <>
            {providers.map(p => (
              <LegendItem key={p.id} color={providerColor(p.id)} label={p.name} />
            ))}
            <LegendItem color={C.ink2} shape="dot" label="Frontier" />
            <LegendItem color={C.ink2} shape="diamond" label="Mid" />
            <LegendItem color={C.ink2} shape="square" label="Lite" />
            <LegendItem color={C.ink2} shape="line" dashed label="Cohort median" />
            {yMode === 'calendar' && <LegendItem color={C.ink3} shape="line" dashed label={`Humans (${fmtNum(humanMedian)})`} />}
            {!skipped && yMode === 'calendar' && <LegendItem color={C.accent} shape="line" dashed label={`You (${formatTimelineValue(userYear)})`} />}
          </>
        }
        source="scripts/elicit-models.mjs · research/models/*.json (27–28 Nov 2026)"
        caveat="Models sharing a cutoff month are dodged horizontally when vertically close. On desktop, the right-hand density strip compares the AI model distribution against external 2026 human/market forecasts."
      >
        {width => renderGraphA(width)}
      </Figure>

      {/* Graph 4B */}
      {briefedModels.length > 0 && (
        <Figure
          id="model-context-shift"
          title="B. How much do models move when briefed on late-2026 evidence?"
          subtitle="Hollow marks show blind cutoff-only medians; filled marks show medians after reading a balanced Nov 2026 empirical briefing (advances + bottlenecks, zero human timeline predictions)."
          controls={
            <>
              <Segmented
                label="Context shift chart layout"
                value={shiftView}
                onChange={v => { tipB.clear(); setShiftView(v) }}
                options={[
                  { value: 'cutoff', label: 'By Cutoff Date' },
                  { value: 'sorted', label: 'Sorted by Shift' },
                ]}
              />
              {labFilter !== 'all' && (
                <button
                  type="button"
                  className="filter-pill is-active"
                  onClick={() => { tipA.clear(); tipB.clear(); setLabFilter('all') }}
                >
                  Showing {providerName(labFilter)} only ×
                </button>
              )}
            </>
          }
          legend={
            <>
              <LegendItem color={C.ink2} hollow label="Blind (cutoff-only)" />
              <LegendItem color={C.ink2} label="With Nov 2026 briefing" />
              {providers.map(p => (
                <LegendItem key={p.id} color={providerColor(p.id)} shape="arrow" label={p.name} />
              ))}
              <LegendItem color={C.model} shape="square" label={`Briefed IQR (${fmtNum(kpis.briefedQ25)}–${fmtNum(kpis.briefedQ75)})`} />
              <LegendItem color={C.ink3} shape="line" dashed label={`Humans (${fmtNum(humanMedian)})`} />
              {!skipped && <LegendItem color={C.accent} shape="line" dashed label={`You (${formatTimelineValue(userYear)})`} />}
            </>
          }
          source="scripts/elicit-models.mjs (--mode briefed, 28 Nov 2026)"
          caveat="Even when explicitly told that holding steady or moving later is equally valid and shown RLI's 78.75% freelance failure rate, every tested model pulled earlier and converged tightly around 2029.5–2031.5."
        >
          {width => renderGraphB(width)}
        </Figure>
      )}

      <details className="chart-data">
        <summary>Inspect both prompts &amp; all {models.length} raw model trial logs</summary>
        <div className="callout-box" style={{ marginTop: '0.75rem' }}>
          <h4>Condition 1 — Blind Cutoff-Only Prompt (Zero Priming)</h4>
          <p style={{ margin: '0 0 0.75rem' }}>“{metadata?.blind_prompt}”</p>
          <h4>Condition 2 — Balanced Nov 2026 Empirical Briefing ({metadata?.briefing_version})</h4>
          <p style={{ margin: 0 }}>“{metadata?.briefed_prompt}”</p>
        </div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Raw AI model trial results">
          <table>
            <thead>
              <tr>
                <th scope="col">Model &amp; Cutoff</th>
                <th scope="col">Lab / Tier</th>
                <th scope="col">Blind (10–90%)</th>
                <th scope="col">Briefed (Δ)</th>
                <th scope="col">Sample Rationales (Blind vs. Briefed)</th>
              </tr>
            </thead>
            <tbody>
              {models.map(m => (
                <tr key={m.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>{m.name}</strong><br />
                    <span className="tip-muted">Cutoff: {m.cutoff_label}</span><br />
                    <code style={{ fontSize: '0.7rem' }}>{m.file_path}</code>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {providerName(m.provider)}<br />
                    <span className="tip-muted">{TIERS[m.tier]?.short ?? 'Model'}</span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                    <strong>{m.median_year}</strong> <span className="tip-muted">[{m.min_year}–{m.max_year}]</span><br />
                    <span className="tip-muted">10–90%: {m.early_10_median}–{m.late_90_median}</span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                    {m.briefed ? (
                      <>
                        <strong>{m.briefed.median_year}</strong>{' '}
                        <span style={{ color: 'var(--accent-ink)' }}>({m.briefed.delta_median_years >= 0 ? '+' : ''}{m.briefed.delta_median_years}y)</span><br />
                        <span className="tip-muted">10–90%: {m.briefed.early_10_median}–{m.briefed.late_90_median}</span>
                      </>
                    ) : (
                      <span className="tip-muted">—</span>
                    )}
                  </td>
                  <td>
                    <div style={{ marginBottom: '0.25rem' }}>
                      <strong style={{ fontSize: '0.72rem' }}>Blind:</strong> {m.runs[0]?.rationale}
                    </div>
                    {m.briefed && (
                      <div>
                        <strong style={{ fontSize: '0.72rem', color: 'var(--accent-ink)' }}>Briefed:</strong> {m.briefed.runs[0]?.rationale}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
