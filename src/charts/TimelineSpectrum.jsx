import { useMemo, useState } from 'react'
import { scaleLinear } from 'd3-scale'
import { C, Figure, LegendItem, Tooltip, svgSize, usePinnableTip } from './kit.jsx'
import { ProvenanceChip } from '../components/ProvenanceChip.jsx'
import { formatTimelineValue } from '../lib/dates.js'
import { GROUP_LABELS, SCOPE_FILTERS, SCOPES, matchesScopeFilter, tagKey } from '../lib/provenance.js'

function providerColor(provider) {
  if (provider === 'gemini') return C.google
  if (provider === 'anthropic') return C.anthropic
  if (provider === 'openai') return C.openai
  if (provider === 'xai') return C.xai
  return C.model
}

function itemColor(item) {
  if (item.kind === 'model') return providerColor(item.provider)
  return C[tagKey(item.provenance_tag)] ?? C.estimate
}

function getEraBucket(madeDate) {
  if (madeDate >= '2026-10-01') return 'late_2026'
  return 'earlier_2024_2026'
}

const ERA_ORDER = [
  { id: 'late_2026', title: 'Made Late 2026 (Oct–Nov 2026)' },
  { id: 'earlier_2024_2026', title: 'Made Earlier (2024 – Sep 2026)' },
  { id: 'models_nov26', title: 'AI Models (Queried 27 Nov 2026 · Sorted by Cutoff)' },
]

const GROUP_ORDER = ['author', 'frontier_insiders', 'collectives_markets', 'researchers', 'models']

export default function TimelineSpectrum({ people, models, userYear, userRange, skipped, onJumpFile }) {
  const [orgMode, setOrgMode] = useState('when') // 'when' | 'group'
  const [scopeFilter, setScopeFilter] = useState('all')
  const [zoom, setZoom] = useState('zoom2036') // 'zoom2036' | 'full'
  const tip = usePinnableTip({ focusOnKeyPin: true })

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

    const modelRows = models.map(m => ({
      id: `model-${m.id}`,
      name: m.name,
      provider: m.provider,
      subLabel: `Cutoff ${m.cutoff_label}`,
      sortDate: m.cutoff_date,
      group: 'models',
      era: 'models_nov26',
      scope: 'disembodied_asi',
      provenance_tag: m.provenance_tag,
      year: m.median_year,
      minYear: m.min_year,
      maxYear: m.max_year,
      window: `Median ${m.median_year} (trials ${m.min_year}–${m.max_year}, 10–90% ${m.early_10_median}–${m.late_90_median})`,
      quote: m.runs[0]?.rationale || '',
      affiliation: `${m.provider === 'gemini' ? 'Google' : 'Anthropic'} · ${m.n_runs} trials`,
      sourceTitle: `Cutoff docs (${m.cutoff_label})`,
      sourceUrl: m.cutoff_url,
      filePath: m.file_path,
      kind: 'model',
    }))

    return [...humanRows, ...modelRows]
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
        if (era.id === 'models_nov26') {
          items.sort((a, b) => a.sortDate.localeCompare(b.sortDate) || a.year - b.year)
        } else {
          items.sort((a, b) => (a.group === 'author' ? -1 : b.group === 'author' ? 1 : b.sortDate.localeCompare(a.sortDate) || a.year - b.year))
        }
        return { id: era.id, title: era.title, items }
      }).filter(s => s.items.length > 0)
    }

    return GROUP_ORDER.map(g => {
      const items = filtered.filter(e => e.group === g)
      items.sort((a, b) => a.year - b.year)
      return { id: g, title: GROUP_LABELS[g], items }
    }).filter(s => s.items.length > 0)
  }, [unifiedEntries, scopeFilter, orgMode])

  const domainMax = zoom === 'zoom2036' ? 2036.5 : 2051.5
  const ticks = zoom === 'zoom2036' ? [2027, 2029, 2031, 2033, 2035] : [2027, 2030, 2035, 2040, 2045, 2050]

  const renderChart = width => {
    const w = Math.max(300, width)
    const stacked = w < 640
    const labelW = stacked ? 0 : Math.min(260, Math.round(w * 0.38))
    const x0 = labelW + 14
    const x1 = w - 24
    const x = scaleLinear().domain([2026.5, domainMax]).range([x0, x1]).clamp(true)

    const rowH = stacked ? 50 : 32
    const headH = 26
    let y = 8

    const userRow = !skipped ? { top: y, cy: y + (stacked ? 32 : 16) } : null
    if (!skipped) y += rowH + 10

    const layout = sections.map(sec => {
      const headY = y
      y += headH
      const items = sec.items.map(item => {
        const top = y
        y += rowH
        return { item, top, cy: top + (stacked ? 32 : 16) }
      })
      y += 10
      return { ...sec, headY, items }
    })

    const axisY = y + 4
    const height = axisY + 28
    const act = tip.datum
    const userLabel = formatTimelineValue(userYear)

    return (
      <>
        <svg {...svgSize(w, height)} role="group" aria-label="Predictions timeline organized by when each prediction was made">
          {ticks.map(t => (
            <g key={t} aria-hidden="true">
              <line x1={x(t)} x2={x(t)} y1={4} y2={axisY} stroke={C.grid} strokeWidth={1} />
              <text x={x(t)} y={axisY + 16} fontSize={11} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">
                {t === 2050 ? '2050+' : t}
              </text>
            </g>
          ))}
          <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke={C.rule} strokeWidth={1} />

          {/* User pinned reference row & vertical line */}
          {userRow && (
            <g>
              <line
                x1={x(userYear)}
                x2={x(userYear)}
                y1={userRow.cy}
                y2={axisY}
                stroke={C.accent}
                strokeWidth={1.6}
                strokeDasharray="4 3"
                opacity={0.7}
              />
              <rect x={0} y={userRow.top} width={w} height={rowH - 2} rx={6} fill={C.accentSoft} opacity={0.42} />
              <text x={6} y={stacked ? userRow.top + 15 : userRow.cy + 4} fontSize={12} fontWeight={700} fill={C.accent}>
                You · {userLabel}
                {userRange?.enabled && (
                  <tspan dx={6} fontWeight={500} fontSize={10.5} fill={C.ink2}>
                    ({formatTimelineValue(userRange.low)}–{formatTimelineValue(userRange.high)})
                  </tspan>
                )}
              </text>
              {userRange?.enabled && (
                <line
                  x1={x(userRange.low)}
                  x2={x(userRange.high)}
                  y1={userRow.cy}
                  y2={userRow.cy}
                  stroke={C.accent}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  opacity={0.5}
                />
              )}
              <path
                d={`M ${x(userYear)} ${userRow.cy - 7} L ${x(userYear) + 7} ${userRow.cy} L ${x(userYear)} ${userRow.cy + 7} L ${x(userYear) - 7} ${userRow.cy} Z`}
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
                const cx = x(item.year)
                const clipped = item.year > domainMax
                const isActive = tip.active === item.id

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
                    <text x={4} y={stacked ? top + 14 : cy + 4} fontSize={12} fontWeight={600} fill={C.ink}>
                      {item.name}
                      <tspan dx={6} fontSize={10.5} fontWeight={500} fill={C.ink3} fontFamily="var(--font-mono)">
                        {item.subLabel}
                      </tspan>
                    </text>

                    {!stacked && <line x1={x0} x2={cx} y1={cy} y2={cy} stroke={C.grid} strokeWidth={1} />}

                    {item.minYear != null && item.maxYear != null && !clipped && (
                      <line
                        x1={x(item.minYear)}
                        x2={x(item.maxYear)}
                        y1={cy}
                        y2={cy}
                        stroke={color}
                        strokeWidth={3}
                        opacity={0.45}
                        strokeLinecap="round"
                      />
                    )}

                    {clipped ? (
                      <g>
                        <line x1={x1 - 18} x2={x1 - 2} y1={cy} y2={cy} stroke={color} strokeWidth={2} />
                        <path d={`M ${x1 - 7} ${cy - 4} L ${x1} ${cy} L ${x1 - 7} ${cy + 4}`} fill="none" stroke={color} strokeWidth={2} />
                        <text x={x1 - 22} y={cy + 4} fontSize={10} fontWeight={600} fill={color} textAnchor="end" fontFamily="var(--font-mono)">
                          {item.year >= 2050 ? '2050+' : Math.round(item.year)} →
                        </text>
                      </g>
                    ) : (
                      <>
                        <circle cx={cx} cy={cy} r={5.5} fill={color} stroke={C.paper} strokeWidth={1} />
                        <text
                          x={cx + (cx > (stacked ? (x0 + x1) / 2 : x1 - 110) ? -9 : 9)}
                          y={cy + 4}
                          fontSize={10.5}
                          fill={C.ink2}
                          textAnchor={cx > (stacked ? (x0 + x1) / 2 : x1 - 110) ? 'end' : 'start'}
                        >
                          {stacked
                            ? (item.year >= 2050 ? '2050+' : (Number.isInteger(item.year) ? item.year : item.year.toFixed(1)))
                            : item.window}
                        </text>
                      </>
                    )}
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
              {act.item.sourceUrl.startsWith('http') && (
                <a href={act.item.sourceUrl} target="_blank" rel="noopener noreferrer">Primary source ↗</a>
              )}
              <button
                type="button"
                className="linklike"
                style={{ fontSize: '0.76rem' }}
                onClick={() => { tip.clear(); onJumpFile(act.item.id) }}
              >
                Open source file →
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
      <h2 id="spectrum-heading" className="section__title">Predictions organized by when they were made</h2>

      <Figure
        id="timeline-spectrum"
        title="Current forecasts across experts, markets, and AI models"
        subtitle="Click any row for quote & source · Dates beside names show publication or model training cutoff."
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
            <div className="rail-group" role="group" aria-labelledby="rail-range">
              <p className="rail-label" id="rail-range">Range</p>
              <div className="rail-segmented">
                <button
                  type="button"
                  className={zoom === 'zoom2036' ? 'is-active' : ''}
                  aria-pressed={zoom === 'zoom2036'}
                  onClick={() => { tip.clear(); setZoom('zoom2036') }}
                >
                  2026–36
                </button>
                <button
                  type="button"
                  className={zoom === 'full' ? 'is-active' : ''}
                  aria-pressed={zoom === 'full'}
                  onClick={() => { tip.clear(); setZoom('full') }}
                >
                  2026–50+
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
            <LegendItem color={C.google} label="Google (Gemini)" />
            <LegendItem color={C.anthropic} label="Anthropic (Claude)" />
            <LegendItem color={C.vendor} label="Lab / Insider" />
            <LegendItem color={C.estimate} label="Independent Estimate" />
            <LegendItem color={C.market} label="Market" />
            <LegendItem color={C.conversation} label="Author (27 Nov)" />
          </>
        }
        source="research/people/*.md & research/models/*.json (27 Nov 2026)"
      >
        {width => renderChart(width)}
      </Figure>
    </section>
  )
}
