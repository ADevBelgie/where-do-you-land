import { useState } from 'react'
import { ProvenanceChip } from './ProvenanceChip.jsx'
import { GROUP_LABELS, SCOPES } from '../lib/provenance.js'

export default function SourceDirectory({ people, models, activeFileId, setActiveFileId }) {
  const [groupFilter, setGroupFilter] = useState('all')

  const visiblePeople = groupFilter === 'all'
    ? people
    : people.filter(p => (groupFilter === 'shifted' ? Boolean(p.pre2020) : p.group === groupFilter))

  return (
    <section className="section" id="sources" aria-labelledby="sources-heading">
      <span className="section__num" aria-hidden="true">05</span>
      <h2 id="sources-heading" className="section__title">Per-person &amp; per-model source files</h2>
      <p className="section__lead">
        Every tracked person, market, and AI model has its own dedicated source file under <code>research/people/</code> ({people.length} Markdown files) or <code>research/models/</code> ({models.length} JSON files) with verified primary URLs.
      </p>

      <div className="filter-pills" style={{ marginBottom: '1.1rem' }} role="group" aria-label="Filter source files">
        <button
          type="button"
          className={`filter-pill${groupFilter === 'all' ? ' is-active' : ''}`}
          aria-pressed={groupFilter === 'all'}
          onClick={() => setGroupFilter('all')}
        >
          All people &amp; markets ({people.length})
        </button>
        <button
          type="button"
          className={`filter-pill${groupFilter === 'shifted' ? ' is-active' : ''}`}
          aria-pressed={groupFilter === 'shifted'}
          onClick={() => setGroupFilter('shifted')}
        >
          With pre-2020 baseline ({people.filter(p => Boolean(p.pre2020)).length})
        </button>
        {['frontier_insiders', 'researchers', 'collectives_markets'].map(g => (
          <button
            key={g}
            type="button"
            className={`filter-pill${groupFilter === g ? ' is-active' : ''}`}
            aria-pressed={groupFilter === g}
            onClick={() => setGroupFilter(g)}
          >
            {GROUP_LABELS[g]}
          </button>
        ))}
      </div>

      <div className="source-cards-grid">
        {visiblePeople.map(p => {
          const isOpen = activeFileId === p.id
          return (
            <details
              key={p.id}
              id={`file-${p.id}`}
              className={`person-card${isOpen ? ' is-flash' : ''}`}
              open={isOpen}
              onToggle={e => {
                if (e.currentTarget.open) setActiveFileId(p.id)
                else if (isOpen) setActiveFileId(null)
              }}
            >
              <summary className="person-card__summary">
                <div>
                  <strong>{p.group === 'author' ? `${p.name} (Author)` : p.name}</strong> <span className="tip-muted">· {p.affiliation}</span>
                  <div className="person-card__meta">
                    <ProvenanceChip tag={p.provenance_tag} />
                    <span className={`scope-badge${SCOPES[p.scope]?.matchesHeadline ? ' scope-badge--match' : ''}`}>
                      {SCOPES[p.scope]?.short}
                    </span>
                    <span className="stale-badge">Made {p.current.made_label}</span>
                    {p.pre2020 && <span className="stale-badge">Pre-2020: {p.pre2020.made_label}</span>}
                  </div>
                </div>
                <span className="person-card__year">{p.current.window}</span>
              </summary>

              <div className="person-card__body">
                <p className="tip-muted" style={{ marginTop: 0 }}>
                  Source file: <code>{p.file_path}</code> · Target: {p.target_definition}
                </p>

                {p.pre2020 && (
                  <div className="quote-block">
                    <strong>Pre-2020 ({p.pre2020.made_label}):</strong> {p.pre2020.window}
                    <br />
                    <span className="tip-muted">“{p.pre2020.quote}”</span>
                    <br />
                    <a href={p.pre2020.source_url} target="_blank" rel="noopener noreferrer">
                      {p.pre2020.source_title} ↗
                    </a>
                  </div>
                )}

                <div className="quote-block">
                  <strong>Latest ({p.current.made_label}):</strong> {p.current.window}
                  <br />
                  <span className="tip-muted">“{p.current.quote}”</span>
                  <br />
                  {p.current.source_url.startsWith('http') ? (
                    <a href={p.current.source_url} target="_blank" rel="noopener noreferrer">
                      {p.current.source_title} ↗
                    </a>
                  ) : (
                    <code>{p.current.source_url}</code>
                  )}
                </div>
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}
