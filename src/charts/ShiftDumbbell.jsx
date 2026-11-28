import { useMemo } from 'react'
import { scaleLinear } from 'd3-scale'
import { C, Figure, LegendItem, Tooltip, svgSize, usePinnableTip } from './kit.jsx'
import { formatTimelineValue } from '../lib/dates.js'

export default function ShiftDumbbell({ people, userYear, skipped, onJumpFile }) {
  const tip = usePinnableTip({ focusOnKeyPin: true })

  const rows = useMemo(() => {
    return people
      .filter(p => Boolean(p.pre2020))
      .map(p => ({
        ...p,
        delta: p.current.year - p.pre2020.year,
      }))
      .sort((a, b) => a.delta - b.delta || a.current.year - b.current.year)
  }, [people])

  const renderChart = width => {
    const w = Math.max(300, width)
    const stacked = w < 640
    const labelW = stacked ? 0 : 210
    const x0 = labelW + 16
    const x1 = w - 26
    const x = scaleLinear().domain([2021, 2056]).range([x0, x1]).clamp(true)

    const rowH = stacked ? 54 : 38
    let y = 16
    const items = rows.map(r => {
      const top = y
      y += rowH
      return { r, top, cy: top + (stacked ? 35 : 19) }
    })
    const axisY = y + 8
    const height = axisY + 28
    const ticks = [2025, 2030, 2035, 2040, 2045, 2050, 2055]
    const act = tip.datum
    const userLabel = formatTimelineValue(userYear)

    return (
      <>
        <svg {...svgSize(w, height)} role="group" aria-label="Historical shift in AGI timelines from pre-2020 to 2026">
          {ticks.map(t => (
            <g key={t} aria-hidden="true">
              <line x1={x(t)} x2={x(t)} y1={8} y2={axisY} stroke={C.grid} />
              <text x={x(t)} y={axisY + 16} fontSize={11} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">
                {t >= 2055 ? '2055+' : t}
              </text>
            </g>
          ))}
          <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke={C.rule} />

          {!skipped && (
            <g aria-hidden="true">
              <line
                x1={x(userYear)}
                x2={x(userYear)}
                y1={6}
                y2={axisY}
                stroke={C.accent}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                opacity={0.7}
              />
              <text x={x(userYear)} y={12} fontSize={10} fontWeight={700} fill={C.accent} textAnchor="middle" fontFamily="var(--font-mono)">
                You ({userLabel})
              </text>
            </g>
          )}

          {items.map(({ r, top, cy }) => {
            const xPre = x(r.pre2020.year)
            const xCur = x(r.current.year)
            const movedEarlier = r.delta < -0.5
            const movedLater = r.delta > 0.5
            const absYrs = Math.abs(r.delta)
            const shiftText = absYrs < 0.5
              ? 'held steady'
              : `${r.delta < 0 ? '−' : '+'}${absYrs < 10 ? absYrs.toFixed(1).replace(/\.0$/, '') : Math.round(absYrs)} yrs`
            const lineCol = movedEarlier ? C.accent : movedLater ? C.vendor : C.ink3
            const isActive = tip.active === r.id

            return (
              <g
                key={r.id}
                {...tip.bind(r.id, { r, cx: xCur, cy }, { label: `Shift details: ${r.name}` })}
                style={{ cursor: 'pointer' }}
                aria-label={`${r.name}: ${r.pre2020.made_label} (${r.pre2020.window}) to ${r.current.made_label} (${r.current.window}), ${shiftText}`}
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
                <text x={4} y={stacked ? top + 15 : cy + 4} fontSize={12} fontWeight={600} fill={C.ink}>
                  {r.name}
                  <tspan dx={6} fontSize={10.5} fontWeight={600} fill={lineCol} fontFamily="var(--font-mono)">
                    {shiftText}
                  </tspan>
                </text>

                {Math.abs(xPre - xCur) > 3 && (
                  <line x1={xPre} x2={xCur} y1={cy} y2={cy} stroke={lineCol} strokeWidth={2.2} />
                )}

                <circle cx={xPre} cy={cy} r={5} fill={C.paper} stroke={C.ink2} strokeWidth={1.8} />
                <circle cx={xCur} cy={cy} r={5.8} fill={lineCol} stroke={C.paper} strokeWidth={1} />

                {!stacked && (
                  <>
                    <text x={xPre + (xPre >= xCur ? 9 : -9)} y={cy + 3.5} fontSize={10} fill={C.ink3} textAnchor={xPre >= xCur ? 'start' : 'end'} fontFamily="var(--font-mono)">
                      {r.pre2020.made_label}
                    </text>
                    <text x={xCur + (xCur <= xPre ? -9 : 9)} y={cy + 3.5} fontSize={10} fontWeight={600} fill={lineCol} textAnchor={xCur <= xPre ? 'end' : 'start'} fontFamily="var(--font-mono)">
                      {r.current.made_label}
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>

        {act && (
          <Tooltip x={Math.min(act.cx, w - 40)} y={act.cy} width={w} {...tip.tipProps}>
            <span className="tip-line">
              <strong>{act.r.name}</strong> · <span className="tip-muted">{act.r.affiliation}</span>
            </span>
            <span className="tip-line">
              <strong>{act.r.pre2020.made_label}:</strong> {act.r.pre2020.window}<br />
              <span className="tip-muted">“{act.r.pre2020.quote}”</span>{' '}
              <a href={act.r.pre2020.source_url} target="_blank" rel="noopener noreferrer">source ↗</a>
            </span>
            <span className="tip-line" style={{ marginTop: '0.3rem' }}>
              <strong>{act.r.current.made_label}:</strong> {act.r.current.window}<br />
              <span className="tip-muted">“{act.r.current.quote}”</span>{' '}
              <a href={act.r.current.source_url} target="_blank" rel="noopener noreferrer">source ↗</a>
            </span>
            <span className="tip-line" style={{ marginTop: '0.3rem' }}>
              <button
                type="button"
                className="linklike"
                style={{ fontSize: '0.76rem' }}
                onClick={() => { tip.clear(); onJumpFile(act.r.id) }}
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
    <section className="section" id="shifts" aria-labelledby="shifts-heading">
      <span className="section__num" aria-hidden="true">03</span>
      <h2 id="shifts-heading" className="section__title">How much predictions moved from pre-2020 to 2026</h2>
      <p className="section__lead">
        Pre-2020 baselines vs. 2024–2026 revisions across {rows.length} forecasters—several pulled timelines in by ~20 years, while others barely moved.
      </p>

      <Figure
        id="shift-dumbbell"
        title="Pre-2020 baseline vs. current 2024–2026 forecast"
        subtitle="Sorted by magnitude of shift. Qualitative phrases like 'many decades away' or '30–50+ years' use conservative midpoints noted in each person's source file."
        legend={
          <>
            <LegendItem color={C.ink2} hollow label="Pre-2020 baseline" />
            <LegendItem color={C.accent} label="Moved earlier (2024–2026)" />
            <LegendItem color={C.ink3} label="Held steady" />
            {!skipped && <LegendItem color={C.accent} shape="line" dashed label="Your prediction" />}
          </>
        }
        source="research/people/*.md (primary pre-2020 & 2026 quotes)"
      >
        {width => renderChart(width)}
      </Figure>
    </section>
  )
}
