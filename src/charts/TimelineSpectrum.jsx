import { useId, useMemo, useState } from 'react'
import { quantile } from 'd3-array'
import { scaleLinear } from 'd3-scale'
import { C, Figure, LegendItem, Tooltip, svgSize, usePinnableTip } from './kit.jsx'
import { ProvenanceChip } from '../components/ProvenanceChip.jsx'
import { formatCompactYear, formatTimelineValue } from '../lib/dates.js'
import { GROUP_LABELS, SCOPE_FILTERS, SCOPES, matchesScopeFilter, tagKey } from '../lib/provenance.js'

const LOG_BASE = 2026.5
const LOG_MAX = 2051

function toLog(year) {
  return Math.log1p(Math.max(0, Math.min(LOG_MAX, year) - LOG_BASE))
}

function itemColor(item) {
  if (item.kind === 'model_summary') return C.model
  return C[tagKey(item.provenance_tag)] ?? C.estimate
}

function getEraBucket(madeDate) {
  if (madeDate >= '2026-10-01') return 'late_2026'
  return 'earlier_2024_2026'
}

const ERA_ORDER = [
  { id: 'late_2026', title: 'Made Late 2026 (Oct–Nov 2026)' },
  { id: 'earlier_2024_2026', title: 'Made Earlier (2024 – Sep 2026)' },
  { id: 'models_nov26', title: 'AI Models Summary (See Section 04)' },
]

const GROUP_ORDER = ['author', 'frontier_insiders', 'collectives_markets', 'researchers', 'models']

export default function TimelineSpectrum({ people, models, userYear, userRange, skipped, onJumpFile }) {
  const [orgMode, setOrgMode] = useState('when') // 'when' | 'group'
  const [scopeFilter, setScopeFilter] = useState('all')
  const tip = usePinnableTip({ focusOnKeyPin: true })
  const clipId = useId()

  const unifiedEntries = useMemo(() => {
    const humanRows = people.map(p => ({
      id: p.id,
      name: p.group === 'author' ? `${p.name} (Author)` : p.name,
      subLabel: p.current.made_label,
      sortDate: p.current.made_date,
      group: p.group,
      era: getEraBucket(p.current.made_date),
      scope: p.scope,
      provenance_tag: p.provenance_tag,
      year: p.current.year,
      compactYear: formatCompactYear(p.current.year),
      minYear: null,
      maxYear: null,
      window: p.current.window,
      quote: p.current.quote,
      affiliation: p.affiliation,
      sourceTitle: p.current.source_title,
      sourceUrl: p.current.source_url,
      filePath: p.file_path,
      kind: 'person',
    }))

    const blindMeds = models.map(m => m.median_year).sort((a, b) => a - b)
    const briefedMeds = models.filter(m => m.briefed).map(m => m.briefed.median_year).sort((a, b) => a - b)
    const modelSummaries = []

    if (blindMeds.length > 0) {
      const q25 = quantile(blindMeds, 0.25)
      const q50 = quantile(blindMeds, 0.5)
      const q75 = quantile(blindMeds, 0.75)
      modelSummaries.push({
        id: 'model-summary-blind',
        name: `AI Models · Cutoff-Only (${models.length})`,
        subLabel: 'Blind median',
        sortDate: '2026-11-27',
        group: 'models',
        era: 'models_nov26',
        scope: 'disembodied_asi',
        provenance_tag: 'Model-elicited',
        year: q50,
        compactYear: formatCompactYear(q50),
        minYear: q25,
        maxYear: q75,
        window: `Median ${q50} · IQR ${q25}–${q75} across ${models.length} models`,
        quote: 'Standardized zero-priming elicitation based solely on each model’s pre-cutoff weights (Section 04A).',
        affiliation: `${models.length} models · 4–5 trials each`,
        sourceTitle: 'Section 04: AI model distribution',
        sourceUrl: '',
        kind: 'model_summary',
      })
    }

    if (briefedMeds.length > 0) {
      const q25 = quantile(briefedMeds, 0.25)
      const q50 = quantile(briefedMeds, 0.5)
      const q75 = quantile(briefedMeds, 0.75)
      modelSummaries.push({
        id: 'model-summary-briefed',
        name: `AI Models · Nov 2026 (${briefedMeds.length})`,
        subLabel: 'Briefed median',
        sortDate: '2026-11-28',
        group: 'models',
        era: 'models_nov26',
        scope: 'disembodied_asi',
        provenance_tag: 'Model-elicited',
        year: q50,
        compactYear: formatCompactYear(q50),
        minYear: q25,
        maxYear: q75,
        window: `Median ${q50} · IQR ${q25}–${q75} after Nov 2026 empirical briefing`,
        quote: 'Same models given a balanced empirical summary of Nov 2026 advances and bottlenecks (Section 04B).',
        affiliation: `${briefedMeds.length} models · 4 trials each`,
        sourceTitle: 'Section 04: Context shift graph',
        sourceUrl: '',
        kind: 'model_summary',
      })
    }

    return [...humanRows, ...modelSummaries]
  }, [people, models])

  const countsByScope = useMemo(() => {
    const out = {}
    for (const f of SCOPE_FILTERS) {
      out[f.id] = unifiedEntries.filter(e => matchesScopeFilter(e.scope, f.id)).length
    }
    return out
  }, [unifiedEntries])

  const sections = useMemo(() => {
    const filtered = unifiedEntries.filter(e => matchesScopeFilter(e.scope, scopeFilter))
    if (orgMode === 'when') {
      return ERA_ORDER.map(era => {
        const items = filtered.filter(e => e.era === era.id)
        if (era.id !== 'models_nov26') {
          items.sort((a, b) => (a.group === 'author' ? -1 : b.group === 'author' ? 1 : b.sortDate.localeCompare(a.sortDate) || a.year - b.year))
        }
        return { id: era.id, title: era.title, items }
      }).filter(s => s.items.length > 0)
    }

    return GROUP_ORDER.map(g => {
      const items = filtered.filter(e => e.group === g)
      if (g !== 'models') items.sort((a, b) => a.year - b.year)
      return { id: g, title: GROUP_LABELS[g], items }
    }).filter(s => s.items.length > 0)
  }, [unifiedEntries, scopeFilter, orgMode])

  const renderChart = width => {
    const w = Math.max(300, width)
    const stacked = w < 640
    const labelW = stacked ? 0 : Math.min(285, Math.round(w * 0.4))
    const x0 = labelW + 14
    const x1 = w - 20
    const xScale = scaleLinear().domain([toLog(LOG_BASE), toLog(LOG_MAX)]).range([x0, x1]).clamp(true)
    const xAt = yr => xScale(toLog(yr))

    const ticks = w < 460
      ? [2027, 2028, 2030, 2035, 2040, 2050]
      : [2027, 2028, 2029, 2030, 2032, 2035, 2040, 2050]

    const topAxisY = 30
    const rowH = stacked ? 48 : 31
    const headH = 26
    let y = topAxisY + 8

    const userRow = !skipped ? { top: y, cy: y + (stacked ? 30 : 15) } : null
    if (!skipped) y += rowH + 8

    const layout = sections.map(sec => {
      const headY = y
      y += headH
      const items = sec.items.map(item => {
        const top = y
        y += rowH
        return { item, top, cy: top + (stacked ? 30 : 15) }
      })
      y += 8
      return { ...sec, headY, items }
    })

    const axisY = y + 4
    const height = axisY + 28
    const act = tip.datum
    const userLabel = formatTimelineValue(userYear)

    return (
      <>
        <svg {...svgSize(w, height)} role="group" aria-label="Predictions timeline on a non-linear log-horizon scale">
          <defs>
            {!stacked && (
              <clipPath id={clipId}>
                <rect x={0} y={0} width={Math.max(40, labelW - 4)} height={height} />
              </clipPath>
            )}
          </defs>

          <text x={x0} y={10} fontSize={10} fill={C.ink3} fontFamily="var(--font-mono)">
            Log-horizon scale →
          </text>

          {ticks.map(t => (
            <g key={t} aria-hidden="true">
              <text x={xAt(t)} y={23} fontSize={10.5} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">
                {t >= 2050 ? '2050+' : t}
              </text>
              <line x1={xAt(t)} x2={xAt(t)} y1={topAxisY} y2={axisY} stroke={C.grid} strokeWidth={1} />
              <text x={xAt(t)} y={axisY + 16} fontSize={10.5} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">
                {t >= 2050 ? '2050+' : t}
              </text>
            </g>
          ))}
          <line x1={x0} x2={x1} y1={topAxisY} y2={topAxisY} stroke={C.rule} strokeWidth={1} />
          <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke={C.rule} strokeWidth={1} />

          {/* User pinned reference row & vertical line */}
          {userRow && (
            <g>
              {!stacked && (
                <line
                  x1={xAt(userYear)}
                  x2={xAt(userYear)}
                  y1={topAxisY}
                  y2={axisY}
                  stroke={C.accent}
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  opacity={0.72}
                />
              )}
              <rect x={0} y={userRow.top} width={w} height={rowH - 2} rx={6} fill={C.accentSoft} opacity={0.42} />
              <text x={6} y={stacked ? userRow.top + 14 : userRow.cy + 4} fontSize={12} fontWeight={700} fill={C.accent}>
                You · {userLabel}
                {userRange?.enabled && (
                  <tspan dx={6} fontWeight={500} fontSize={10.5} fill={C.ink2}>
                    ({formatTimelineValue(userRange.low)}–{formatTimelineValue(userRange.high)})
                  </tspan>
                )}
              </text>
              {userRange?.enabled && (
                <line
                  x1={xAt(userRange.low)}
                  x2={xAt(userRange.high)}
                  y1={userRow.cy}
                  y2={userRow.cy}
                  stroke={C.accent}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  opacity={0.5}
                />
              )}
              <path
                d={`M ${xAt(userYear)} ${userRow.cy - 7} L ${xAt(userYear) + 7} ${userRow.cy} L ${xAt(userYear)} ${userRow.cy + 7} L ${xAt(userYear) - 7} ${userRow.cy} Z`}
                fill={C.accent}
                stroke={C.paper}
                strokeWidth={1.2}
              />
            </g>
          )}

          {layout.map(sec => (
            <g key={sec.id}>
              <text x={0} y={sec.headY + 17} fontSize={11} fontWeight={600} fill={C.ink3} letterSpacing="0.06em" style={{ textTransform: 'uppercase' }}>
                {sec.title}
              </text>
              {sec.items.map(({ item, top, cy }) => {
                const color = itemColor(item)
                const cx = xAt(item.year)
                const isActive = tip.active === item.id
                const hasIqr = item.minYear != null && item.maxYear != null
                const barLeft = hasIqr ? xAt(item.minYear) : cx
                const barRight = hasIqr ? xAt(item.maxYear) : cx
                const flipLeft = barRight > x1 - 70
                const labelX = flipLeft ? barLeft - 9 : barRight + 9

                return (
                  <g
                    key={item.id}
                    {...tip.bind(item.id, { item, cx, cy }, { label: `Details: ${item.name}` })}
                    style={{ cursor: 'pointer' }}
                    aria-label={`${item.name} (${item.subLabel}): ${item.window}`}
                  >
                    <rect
                      x={0}
                      y={top + 1}
                      width={w}
                      height={rowH - 2}
                      rx={4}
                      fill={isActive ? C.grid : 'transparent'}
                      fillOpacity={isActive ? 0.65 : 0}
                    />
                    {stacked && !skipped && (
                      <line
                        x1={xAt(userYear)}
                        x2={xAt(userYear)}
                        y1={cy - 9}
                        y2={cy + 9}
                        stroke={C.accent}
                        strokeWidth={1.5}
                        strokeDasharray="3 2"
                        opacity={0.7}
                      />
                    )}
                    <g clipPath={!stacked ? `url(#${clipId})` : undefined}>
                      <text x={4} y={stacked ? top + 14 : cy + 4} fontSize={12} fontWeight={600} fill={C.ink}>
                        {item.name}
                        <tspan dx={5} fontSize={10} fontWeight={500} fill={C.ink3} fontFamily="var(--font-mono)">
                          {item.subLabel}
                        </tspan>
                      </text>
                    </g>

                    {!stacked && <line x1={x0} x2={cx} y1={cy} y2={cy} stroke={C.grid} strokeWidth={1} />}

                    {hasIqr && (
                      <line
                        x1={barLeft}
                        x2={barRight}
                        y1={cy}
                        y2={cy}
                        stroke={color}
                        strokeWidth={3.5}
                        opacity={0.45}
                        strokeLinecap="round"
                      />
                    )}

                    {item.kind === 'model_summary' ? (
                      <path
                        d={`M ${cx} ${cy - 6} L ${cx + 6} ${cy} L ${cx} ${cy + 6} L ${cx - 6} ${cy} Z`}
                        fill={color}
                        stroke={C.paper}
                        strokeWidth={1}
                      />
                    ) : (
                      <circle cx={cx} cy={cy} r={5.3} fill={color} stroke={C.paper} strokeWidth={1} />
                    )}

                    <text
                      x={labelX}
                      y={cy + 3.5}
                      fontSize={10.5}
                      fontWeight={500}
                      fill={C.ink2}
                      textAnchor={flipLeft ? 'end' : 'start'}
                      fontFamily="var(--font-mono)"
                    >
                      {item.compactYear}
                    </text>
                  </g>
                )
              })}
            </g>
          ))}
        </svg>

        {act && (
          <Tooltip x={Math.min(act.cx, w - 40)} y={act.cy} width={w} {...tip.tipProps}>
            <span className="tip-line">
              <strong>{act.item.name}</strong> · <span className="tip-muted">{act.item.affiliation}</span>
            </span>
            <span className="tip-line" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', margin: '0.25rem 0' }}>
              <ProvenanceChip tag={act.item.provenance_tag} />
              <span className={`scope-badge${SCOPES[act.item.scope]?.matchesHeadline ? ' scope-badge--match' : ''}`}>
                {SCOPES[act.item.scope]?.short}
              </span>
              <span className="stale-badge">{act.item.subLabel}</span>
            </span>
            <span className="tip-line"><strong>Forecast:</strong> {act.item.window}</span>
            {act.item.quote && <span className="tip-line tip-muted">“{act.item.quote}”</span>}
            <span className="tip-line" style={{ marginTop: '0.35rem', display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
              {act.item.sourceUrl?.startsWith('http') && (
                <a href={act.item.sourceUrl} target="_blank" rel="noopener noreferrer">Primary source ↗</a>
              )}
              <button
                type="button"
                className="linklike"
                style={{ fontSize: '0.76rem' }}
                onClick={() => { tip.clear(); onJumpFile(act.item.id) }}
              >
                {act.item.kind === 'model_summary' ? `Explore all ${models.length} models in Section 04 →` : 'Open source file →'}
              </button>
            </span>
          </Tooltip>
        )}
      </>
    )
  }

  return (
    <section className="section" id="spectrum" aria-labelledby="spectrum-heading">
      <span className="section__num" aria-hidden="true">02</span>
      <h2 id="spectrum-heading" className="section__title">Current forecasts across experts, markets &amp; AI models</h2>

      <Figure
        id="timeline-spectrum"
        title="Where the field lands on a full-range log-horizon axis"
        subtitle="Full 2027–2050+ horizon on a log scale so near-term forecasts don’t collide. Click any row for full wording & source."
        aside={
          <>
            <div className="rail-group" role="group" aria-labelledby="rail-order">
              <p className="rail-label" id="rail-order">Order</p>
              <div className="rail-segmented">
                <button
                  type="button"
                  className={orgMode === 'when' ? 'is-active' : ''}
                  aria-pressed={orgMode === 'when'}
                  onClick={() => { tip.clear(); setOrgMode('when') }}
                >
                  Date made
                </button>
                <button
                  type="button"
                  className={orgMode === 'group' ? 'is-active' : ''}
                  aria-pressed={orgMode === 'group'}
                  onClick={() => { tip.clear(); setOrgMode('group') }}
                >
                  Group
                </button>
              </div>
            </div>
            <div className="rail-group" role="group" aria-labelledby="rail-scope">
              <p className="rail-label" id="rail-scope">Scope</p>
              <div className="rail-list">
                {SCOPE_FILTERS.map(f => (
                  <button
                    key={f.id}
                    type="button"
                    className={`rail-option${scopeFilter === f.id ? ' is-active' : ''}`}
                    aria-pressed={scopeFilter === f.id}
                    onClick={() => { tip.clear(); setScopeFilter(f.id) }}
                  >
                    <span>{f.label}</span>
                    <span className="rail-option__count">{countsByScope[f.id] ?? 0}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        }
        legend={
          <>
            {!skipped && <LegendItem color={C.accent} shape="diamond" label="Your prediction" />}
            <LegendItem color={C.vendor} label="Lab / Insider" />
            <LegendItem color={C.estimate} label="Independent Estimate" />
            <LegendItem color={C.market} label="Market" />
            <LegendItem color={C.model} shape="diamond" label="AI Models Median (IQR)" />
            <LegendItem color={C.conversation} label="Author (27 Nov)" />
          </>
        }
        source="research/people/*.md & research/models/*.json (28 Nov 2026)"
      >
        {width => renderChart(width)}
      </Figure>
    </section>
  )
}
