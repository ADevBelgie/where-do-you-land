import {
  MONTHS_2027,
  TIMELINE_STOPS,
  formatTimelineValue,
  nearestStopIndex,
} from '../lib/dates.js'

const QUICK_YEARS = [
  { value: 2027 + 5 / 12, label: '2027', match: y => y < 2028 },
  { value: 2028, label: '2028', match: y => Math.round(y) === 2028 },
  { value: 2030, label: '2030', match: y => Math.round(y) === 2030 },
  { value: 2035, label: '2035', match: y => Math.round(y) === 2035 },
  { value: 2040, label: '2040', match: y => Math.round(y) === 2040 },
  { value: 2050, label: '2050+', match: y => y >= 2050 },
]

const SLIDER_TICKS = [
  { label: 'Jan 2027', idx: 0, align: 'start' },
  { label: '2028', idx: nearestStopIndex(2028), align: 'mid' },
  { label: '2035', idx: nearestStopIndex(2035), align: 'mid' },
  { label: '2043', idx: nearestStopIndex(2043), align: 'mid' },
  { label: '2050+', idx: TIMELINE_STOPS.length - 1, align: 'end' },
]

export default function BlindEntry({ year, setYear, range, setRange, onReveal, onSkip }) {
  const stopIdx = nearestStopIndex(year)
  const displayValue = formatTimelineValue(year)
  const is2027 = year < 2028
  const selectedMonthIdx = is2027 ? Math.max(0, Math.min(11, Math.round((year - 2027) * 12))) : 5
  const maxStop = TIMELINE_STOPS.length - 1

  const applyStop = nextIdx => {
    const clamped = Math.max(0, Math.min(maxStop, nextIdx))
    const nextVal = TIMELINE_STOPS[clamped].value
    setYear(nextVal)
    if (range.enabled) {
      setRange(prev => ({
        ...prev,
        low: Math.min(prev.low, nextVal),
        high: Math.max(prev.high, nextVal),
      }))
    }
  }

  const applyValue = nextVal => {
    setYear(nextVal)
    if (range.enabled) {
      setRange(prev => ({
        ...prev,
        low: Math.min(prev.low, nextVal),
        high: Math.max(prev.high, nextVal),
      }))
    }
  }

  const toggleUncertainty = () => {
    if (range.enabled) {
      setRange(prev => ({ ...prev, enabled: false }))
    } else {
      const lowIdx = Math.max(0, stopIdx - (is2027 ? 3 : 2))
      const highIdx = Math.min(maxStop, stopIdx + (is2027 ? 6 : 4))
      setRange({
        enabled: true,
        low: TIMELINE_STOPS[lowIdx].value,
        high: TIMELINE_STOPS[highIdx].value,
      })
    }
  }

  const handleSubmit = e => {
    e.preventDefault()
    onReveal()
  }

  return (
    <section className="section measure" aria-labelledby="blind-heading">
      <form onSubmit={handleSubmit}>
        <article className="blind-card">
          <p className="blind-card__kicker">Your Prediction · Computer-Based Cognitive Superiority</p>
          <h2 id="blind-heading" className="blind-card__title">
            When will AI reliably outperform every human across virtually all computer-based intellectual work?
          </h2>
          <p className="blind-card__def">
            Software engineering, scientific research, writing, strategy, and messy open-ended judgment—excluding physical robotics. Pick a month in 2027 or a year from 2028 to 2050+.
          </p>

          <div className="year-picker">
            <div className="year-display-row">
              <button
                type="button"
                className="stepper-btn"
                aria-label="Earlier by one step"
                onClick={() => applyStop(stopIdx - 1)}
                disabled={stopIdx <= 0}
              >
                −
              </button>
              <div className="year-big" aria-live="polite" style={is2027 ? { fontSize: 'clamp(2.3rem, 6.2vw, 3.2rem)' } : undefined}>
                {displayValue}
              </div>
              <button
                type="button"
                className="stepper-btn"
                aria-label="Later by one step"
                onClick={() => applyStop(stopIdx + 1)}
                disabled={stopIdx >= maxStop}
              >
                +
              </button>
            </div>

            <label className="single-slider-wrap">
              <span className="sr-only">Target timeline slider (Jan 2027 to 2050+)</span>
              <input
                type="range"
                min={0}
                max={maxStop}
                step={1}
                value={stopIdx}
                onChange={e => applyStop(Number(e.target.value))}
              />
              <div className="slider-ticks" aria-hidden="true">
                {SLIDER_TICKS.map(t => (
                  <span
                    key={t.label}
                    className={`slider-tick${t.align === 'start' ? ' slider-tick--start' : t.align === 'end' ? ' slider-tick--end' : ''}`}
                    style={{ left: `${(t.idx / maxStop) * 100}%` }}
                  >
                    {t.label}
                  </span>
                ))}
              </div>
            </label>

            <div className="chips-row" role="group" aria-label="Quick year picks" style={{ justifyContent: 'center' }}>
              {QUICK_YEARS.map(q => (
                <button
                  key={q.label}
                  type="button"
                  className={`choice-chip${q.match(year) ? ' is-selected' : ''}`}
                  aria-pressed={q.match(year)}
                  onClick={() => applyValue(q.value)}
                >
                  {q.label}
                </button>
              ))}
            </div>

            {is2027 && (
              <div className="month-strip" role="group" aria-label="Pick a month in 2027">
                <p className="month-strip__label">Pick a month in 2027:</p>
                <div className="month-grid">
                  {MONTHS_2027.map(m => (
                    <button
                      key={m.short}
                      type="button"
                      className={`month-btn${selectedMonthIdx === m.index ? ' is-selected' : ''}`}
                      aria-pressed={selectedMonthIdx === m.index}
                      onClick={() => applyValue(m.value)}
                    >
                      {m.short}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="uncertainty-wrap">
              <button
                type="button"
                className="linklike"
                style={{ fontSize: '0.84rem' }}
                aria-expanded={range.enabled}
                onClick={toggleUncertainty}
              >
                {range.enabled ? '− Remove uncertainty range' : '+ Add uncertainty range (optional)'}
              </button>

              {range.enabled && (
                <div className="uncertainty-panel">
                  <div className="uncertainty-grid">
                    <label className="uncertainty-field">
                      <span>Earliest plausible (10%):</span>
                      <select
                        value={nearestStopIndex(range.low)}
                        onChange={e => {
                          const v = TIMELINE_STOPS[Number(e.target.value)].value
                          setRange(prev => ({ ...prev, low: Math.min(v, year) }))
                        }}
                      >
                        {TIMELINE_STOPS.map((s, idx) => (
                          <option key={s.label} value={idx} disabled={s.value > year + 0.001}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="uncertainty-field">
                      <span>Latest plausible (90%):</span>
                      <select
                        value={nearestStopIndex(range.high)}
                        onChange={e => {
                          const v = TIMELINE_STOPS[Number(e.target.value)].value
                          setRange(prev => ({ ...prev, high: Math.max(v, year) }))
                        }}
                      >
                        {TIMELINE_STOPS.map((s, idx) => (
                          <option key={s.label} value={idx} disabled={s.value < year - 0.001}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </article>

        <div className="blind-actions">
          <button type="submit" className="btn-primary">
            See where I land →
          </button>
          <button type="button" className="linklike" style={{ fontSize: '0.84rem' }} onClick={onSkip}>
            Skip and explore the dataset directly
          </button>
        </div>
      </form>
    </section>
  )
}
