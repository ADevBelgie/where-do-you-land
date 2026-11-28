import { useState } from 'react'
import { DATA_AS_OF_LABEL, formatTimelineValue } from '../lib/dates.js'
import { SCOPES, providerName } from '../lib/provenance.js'

function medianOf(nums) {
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function fmtYear(y) {
  if (y >= 2050) return '2050+'
  return Number.isInteger(y) ? String(y) : y.toFixed(1)
}

export default function LandingSummary({ userYear, userRange, skipped, people, models, onEdit }) {
  const [copied, setCopied] = useState(false)

  const externalPeople = people.filter(p => p.group !== 'author')
  const humanMedian = medianOf(externalPeople.map(p => p.current.year))
  const cogMedian = medianOf(externalPeople.filter(p => p.scope !== 'full_agi_embodied').map(p => p.current.year))
  const modelBlindMedian = medianOf(models.map(m => m.median_year))
  const briefedModels = models.filter(m => Boolean(m.briefed))
  const modelBriefedMedian = briefedModels.length ? medianOf(briefedModels.map(m => m.briefed.median_year)) : null
  const labNames = [...new Set(models.map(m => providerName(m.provider)))].join(' & ')

  let closest = people[0]
  let minDiff = Infinity
  if (!skipped) {
    for (const p of people) {
      const d = Math.abs(p.current.year - userYear)
      if (d < minDiff) {
        minDiff = d
        closest = p
      }
    }
  }

  const copyShareUrl = async () => {
    const params = new URLSearchParams()
    params.set('y', userYear.toFixed(4))
    if (userRange?.enabled) {
      params.set('lo', userRange.low.toFixed(4))
      params.set('hi', userRange.high.toFixed(4))
    }
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
    } catch {
      window.history.replaceState(null, '', `?${params.toString()}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
    }
  }

  return (
    <section className="section landing-summary" aria-labelledby="placement-heading">
      <div className="landing-head">
        <div>
          <span className="section__num" aria-hidden="true">01</span>
          <h2 id="placement-heading" className="section__title" style={{ margin: 0 }}>
            {skipped ? `${DATA_AS_OF_LABEL} Landscape` : 'Where you land'}
          </h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="button" className="btn-secondary" onClick={onEdit}>
            {skipped ? 'Enter my prediction' : 'Change my prediction'}
          </button>
          {!skipped && (
            <button type="button" className="btn-secondary" onClick={copyShareUrl}>
              {copied ? 'Link copied ✓' : 'Copy link to my placement'}
            </button>
          )}
        </div>
      </div>

      <div className="landing-cards">
        {!skipped && (
          <div className="stat-card">
            <p className="stat-card__kicker">Your Prediction</p>
            <p className="stat-card__value">{formatTimelineValue(userYear)}</p>
            <p className="stat-card__detail">
              {userRange?.enabled && (
                <>Range: <strong>{formatTimelineValue(userRange.low)} – {formatTimelineValue(userRange.high)}</strong><br /></>
              )}
              {userYear < humanMedian - 0.5
                ? `${(humanMedian - userYear).toFixed(1)} yrs earlier than the external median.`
                : userYear > humanMedian + 0.5
                  ? `${(userYear - humanMedian).toFixed(1)} yrs later than the external median.`
                  : 'Right on the external human/market median.'}
            </p>
          </div>
        )}

        <div className="stat-card stat-card--muted">
          <p className="stat-card__kicker">Human &amp; Market Median</p>
          <p className="stat-card__value">{fmtYear(humanMedian)}</p>
          <p className="stat-card__detail">
            Across {externalPeople.length} external experts &amp; markets (disembodied/SAR subset: {fmtYear(cogMedian)}).
          </p>
        </div>

        <div className="stat-card stat-card--muted">
          <p className="stat-card__kicker">AI Models Median</p>
          <p className="stat-card__value">
            {fmtYear(modelBlindMedian)}
            {modelBriefedMedian != null && (
              <span style={{ color: 'var(--accent-ink)', fontSize: '1.18rem', fontWeight: 500 }}>
                {' '}→ {fmtYear(modelBriefedMedian)}
              </span>
            )}
          </p>
          <p className="stat-card__detail">
            {models.length} {labNames} models: cutoff-only ({fmtYear(modelBlindMedian)}) vs. Nov 2026 context ({fmtYear(modelBriefedMedian ?? modelBlindMedian)}).
          </p>
        </div>

        {!skipped && closest && (
          <div className="stat-card stat-card--muted">
            <p className="stat-card__kicker">Closest Named Anchor</p>
            <p className="stat-card__value" style={{ fontSize: '1.3rem' }}>
              {closest.group === 'author' ? `${closest.name} (Author)` : closest.name}
            </p>
            <p className="stat-card__detail">
              <strong>{closest.current.window}</strong> (made {closest.current.made_label})<br />
              <span className={`scope-badge${SCOPES[closest.scope]?.matchesHeadline ? ' scope-badge--match' : ''}`}>
                {SCOPES[closest.scope]?.short}
              </span>
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
