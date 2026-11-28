import { scaleLinear } from 'd3-scale'
import { C, Figure, LegendItem, Tooltip, svgSize, usePinnableTip } from './kit.jsx'
import { formatTimelineValue } from '../lib/dates.js'

function providerColor(provider) {
  if (provider === 'gemini') return C.google
  if (provider === 'anthropic') return C.anthropic
  if (provider === 'openai') return C.openai
  if (provider === 'xai') return C.xai
  return C.model
}

function providerName(provider) {
  if (provider === 'gemini') return 'Google'
  if (provider === 'anthropic') return 'Anthropic'
  if (provider === 'openai') return 'OpenAI'
  if (provider === 'xai') return 'xAI'
  return provider
}

export default function ModelElicitation({ models, userYear, userRange, skipped }) {
  const tip = usePinnableTip({ focusOnKeyPin: true })

  const renderChart = width => {
    const w = Math.max(300, width)
    const stacked = w < 640
    const labelW = stacked ? 0 : 255
    const x0 = labelW + 14
    const x1 = w - 28
    const x = scaleLinear().domain([2026.5, 2065]).range([x0, x1]).clamp(true)

    const rowH = stacked ? 50 : 34
    let y = 18
    const items = models.map(m => {
      const top = y
      y += rowH
      return { m, top, cy: top + (stacked ? 32 : 17) }
    })
    const axisY = y + 8
    const height = axisY + 28
    const ticks = [2027, 2030, 2035, 2040, 2045, 2050, 2060]
    const act = tip.datum
    const userLabel = formatTimelineValue(userYear)

    return (
      <>
        <svg {...svgSize(w, height)} role="group" aria-label="AI model forecasts ordered by knowledge cutoff date">
          {ticks.map(t => (
            <g key={t} aria-hidden="true">
              <line x1={x(t)} x2={x(t)} y1={8} y2={axisY} stroke={C.grid} />
              <text x={x(t)} y={axisY + 16} fontSize={11} fill={C.ink3} textAnchor="middle" fontFamily="var(--font-mono)">
                {t}
              </text>
            </g>
          ))}
          <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke={C.rule} />

          {!skipped && (
            <g aria-hidden="true">
              {userRange?.enabled && (
                <rect
                  x={x(userRange.low)}
                  y={8}
                  width={Math.max(2, x(userRange.high) - x(userRange.low))}
                  height={axisY - 8}
                  fill={C.accentSoft}
                  opacity={0.28}
                />
              )}
              <line
                x1={x(userYear)}
                x2={x(userYear)}
                y1={6}
                y2={axisY}
                stroke={C.accent}
                strokeWidth={1.6}
                strokeDasharray="4 3"
                opacity={0.8}
              />
              <text x={x(userYear)} y={12} fontSize={10} fontWeight={700} fill={C.accent} textAnchor="middle" fontFamily="var(--font-mono)">
                You ({userLabel})
              </text>
            </g>
          )}

          {items.map(({ m, top, cy }) => {
            const col = providerColor(m.provider)
            const cx = x(m.median_year)
            const x10 = x(m.early_10_median)
            const x90 = x(m.late_90_median)
            const isActive = tip.active === m.id

            return (
              <g
                key={m.id}
                {...tip.bind(m.id, { m, cx, cy }, { label: `Model trials: ${m.name}` })}
                style={{ cursor: 'pointer' }}
                aria-label={`${m.name} (${providerName(m.provider)}), cutoff ${m.cutoff_label}: median ${m.median_year}, 10 to 90% ${m.early_10_median} to ${m.late_90_median}`}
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
                  {m.name}
                  <tspan dx={6} fontSize={10.5} fontWeight={500} fill={C.ink3} fontFamily="var(--font-mono)">
                    Cutoff {m.cutoff_label}
                  </tspan>
                </text>

                {/* 10-90% calibrated interval */}
                <line x1={x10} x2={x90} y1={cy} y2={cy} stroke={col} strokeWidth={2.6} opacity={0.42} strokeLinecap="round" />

                {/* Individual trial medians */}
                {m.runs.map((run, idx) => (
                  <circle
                    key={run.trial}
                    cx={x(run.median_year)}
                    cy={cy + ((idx % 2 === 0 ? -1 : 1) * 2.5)}
                    r={3}
                    fill={col}
                    opacity={0.8}
                  />
                ))}

                {/* Median diamond */}
                <path
                  d={`M ${cx} ${cy - 6} L ${cx + 6} ${cy} L ${cx} ${cy + 6} L ${cx - 6} ${cy} Z`}
                  fill={col}
                  stroke={C.paper}
                  strokeWidth={1.1}
                />

                <text x={x90 + 8} y={cy + 3.5} fontSize={10.5} fontWeight={600} fill={col} fontFamily="var(--font-mono)">
                  {m.median_year}
                </text>
              </g>
            )
          })}
        </svg>

        {act && (
          <Tooltip x={Math.min(act.cx, w - 40)} y={act.cy} width={w} {...tip.tipProps}>
            <span className="tip-line">
              <strong>{act.m.name}</strong> · <span className="tip-muted">{providerName(act.m.provider)} · Cutoff {act.m.cutoff_label}</span>
            </span>
            <span className="tip-line">
              <strong>Median across {act.m.n_runs} trials:</strong> {act.m.median_year} (trial spread {act.m.min_year}–{act.m.max_year})
            </span>
            <span className="tip-line">
              <strong>Calibrated 10%–90%:</strong> {act.m.early_10_median} – {act.m.late_90_median}
            </span>
            <span className="tip-line tip-muted">
              Sample rationale: “{act.m.runs[0]?.rationale}”
            </span>
            <span className="tip-line" style={{ marginTop: '0.3rem' }}>
              <a href={act.m.cutoff_url} target="_blank" rel="noopener noreferrer">Official model cutoff docs ↗</a>
            </span>
          </Tooltip>
        )}
      </>
    )
  }

  return (
    <section className="section" id="models" aria-labelledby="models-heading">
      <span className="section__num" aria-hidden="true">04</span>
      <h2 id="models-heading" className="section__title">AI model forecasts (by cutoff date)</h2>
      <p className="section__lead">
        {models.length} Google (green) and Anthropic (orange) models queried on 27 Nov 2026 with one identical cutoff-only prompt (4–5 trials each).
      </p>

      <Figure
        id="model-elicitation"
        title="When each AI model predicts cognitive superiority"
        subtitle="Median forecast (diamond), individual trials (dots), and 10%–90% range (bar), ordered by training cutoff."
        legend={
          <>
            <LegendItem color={C.google} shape="diamond" label="Google (Gemini)" />
            <LegendItem color={C.anthropic} shape="diamond" label="Anthropic (Claude)" />
            <LegendItem color={C.ink3} label="Individual trial median" />
            <LegendItem color={C.ink3} shape="line" label="10%–90% calibrated span" />
            {!skipped && <LegendItem color={C.accent} shape="line" dashed label="Your prediction" />}
          </>
        }
        source="scripts/elicit-models.mjs · research/models/*.json (27 Nov 2026)"
        caveat="5 Google Gemini models (including Gemini 4 Hydrogen) and 11 Anthropic Claude models completed 4–5 trial runs. Gemini 4 Neon/Argon/Carbon, Gemini 3.1 Pro, and Gemini 3.6–3.8 Flash hit API quota/availability limits (429/503) on this key; scripts/elicit-models.mjs has ready adapters for those plus GPT-5 and Grok-4."
      >
        {width => renderChart(width)}
      </Figure>

      <details className="chart-data">
        <summary>Inspect prompt &amp; all {models.length} raw model trial logs</summary>
        <div className="callout-box" style={{ marginTop: '0.75rem' }}>
          <h4>Exact Prompt Sent to Every Model (Zero Priming, Cutoff-Only)</h4>
          <p style={{ margin: 0 }}>
            “Consider this exact milestone: An AI system that reliably outperforms every human across virtually all computer-based intellectual work — including software engineering, scientific research, strategic reasoning, writing, and messy open-ended judgment (excluding physical robotics). Based solely on your knowledge up to your training cutoff, give your best calibrated forecast as valid JSON with exactly four keys: <code>median_year</code>, <code>early_10_year</code>, <code>late_90_year</code>, and <code>rationale</code> (one plain sentence under 30 words).”
          </p>
        </div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Raw AI model trial results">
          <table>
            <thead>
              <tr>
                <th scope="col">Model &amp; Cutoff</th>
                <th scope="col">Lab</th>
                <th scope="col">Median (Range)</th>
                <th scope="col">10%–90%</th>
                <th scope="col">Trial Rationales</th>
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
                  <td>{providerName(m.provider)}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    <strong>{m.median_year}</strong><br />
                    <span className="tip-muted">[{m.min_year}–{m.max_year}]</span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                    {m.early_10_median}–{m.late_90_median}
                  </td>
                  <td>
                    {m.runs.map(r => (
                      <div key={r.trial} style={{ marginBottom: '0.22rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>#{r.trial} ({r.median_year}):</span> {r.rationale}
                      </div>
                    ))}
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
