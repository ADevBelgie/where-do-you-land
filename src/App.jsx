import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import data from './data/site-data.json'
import { DATA_AS_OF_LABEL } from './lib/dates.js'
import { TAGS } from './lib/provenance.js'
import BlindEntry from './components/BlindEntry.jsx'
import LandingSummary from './components/LandingSummary.jsx'
import TimelineSpectrum from './charts/TimelineSpectrum.jsx'
import ShiftDumbbell from './charts/ShiftDumbbell.jsx'
import ModelElicitation from './charts/ModelElicitation.jsx'
import SourceDirectory from './components/SourceDirectory.jsx'

function readTheme() {
  try {
    const t = localStorage.getItem('wdyl-theme')
    return t === 'light' || t === 'dark' ? t : 'auto'
  } catch {
    return 'auto'
  }
}

const DARK_QUERY = '(prefers-color-scheme: dark)'
const systemTheme = () => (window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light')

function useSystemTheme() {
  const [sys, setSys] = useState('light')
  useEffect(() => {
    setSys(systemTheme())
    const mq = window.matchMedia?.(DARK_QUERY)
    if (!mq) return
    const on = () => setSys(mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return sys
}

function useThemeColor(theme) {
  useEffect(() => {
    const metas = [...document.querySelectorAll('meta[name="theme-color"]')]
    for (const m of metas) m.dataset.auto ??= m.content
    const paper = scheme => metas.find(m => m.media.includes(scheme))?.dataset.auto
    for (const m of metas) m.content = (theme !== 'auto' && paper(theme)) || m.dataset.auto
  }, [theme])
}

function ThemeIcon({ theme }) {
  if (theme === 'light') return <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="4" fill="currentColor" /><g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <line key={a} x1="10" y1="2" x2="10" y2="4" transform={`rotate(${a} 10 10)`} />)}</g></svg>
  if (theme === 'dark') return <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M14.5 13.5A6.5 6.5 0 0 1 7 4a6.5 6.5 0 1 0 7.5 9.5z" fill="currentColor" /></svg>
  return <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10 3a7 7 0 0 1 0 14z" fill="currentColor" /></svg>
}

function LegendChip({ tag }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [tapped, setTapped] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const shown = (hovered || focused || tapped) && !dismissed
  const wrap = useRef(null)
  const tip = useRef(null)
  const tipId = useId()
  const { key, label, blurb } = TAGS[tag]

  useEffect(() => {
    if (!shown) return
    const onKey = e => { if (e.key === 'Escape') setDismissed(true) }
    const onDoc = e => { if (!wrap.current?.contains(e.target)) { setTapped(false); setDismissed(true) } }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDoc)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDoc)
    }
  }, [shown])

  useLayoutEffect(() => {
    const el = tip.current
    if (!shown || !el) return
    const place = () => {
      el.style.transform = ''
      const r = el.getBoundingClientRect()
      const max = document.documentElement.clientWidth - 16
      let dx = 0
      if (r.right > max) dx = max - r.right
      if (r.left + dx < 16) dx = 16 - r.left
      if (dx) el.style.transform = `translateX(${Math.round(dx)}px)`
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [shown])

  const enter = set => () => { set(true); setDismissed(false) }

  return (
    <span className="legend-chip" ref={wrap} onMouseEnter={enter(setHovered)} onMouseLeave={() => setHovered(false)}>
      <button
        type="button"
        className={`tag-chip tag-chip--${key} legend-chip__btn`}
        aria-describedby={tipId}
        onFocus={enter(setFocused)}
        onBlur={() => { setFocused(false); setTapped(false) }}
        onClick={() => {
          if (tapped) { setTapped(false); setDismissed(true) } else { setTapped(true); setDismissed(false) }
        }}
      >
        {label}
      </button>
      <span role="tooltip" id={tipId} ref={tip} className={`legend-chip__tip${shown ? ' is-shown' : ''}`}>{blurb}</span>
    </span>
  )
}

export default function App() {
  const [theme, setThemeState] = useState('auto')
  const [userYear, setUserYear] = useState(2032)
  const [userRange, setUserRange] = useState({ enabled: false, low: 2029, high: 2036 })
  const [revealed, setRevealed] = useState(false)
  const [skipped, setSkipped] = useState(false)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [activeFileId, setActiveFileId] = useState(null)
  const [jumpSeq, setJumpSeq] = useState(0)

  const sys = useSystemTheme()
  const shown = theme === 'auto' ? sys : theme
  const nextTheme = shown === 'dark' ? 'light' : 'dark'

  useEffect(() => {
    setThemeState(readTheme())
    const params = new URLSearchParams(window.location.search)
    const yParam = params.get('y')
    if (yParam) {
      const y = Number(yParam)
      if (Number.isFinite(y) && y >= 2027 && y <= 2050) {
        setUserYear(y)
        const lo = Number(params.get('lo'))
        const hi = Number(params.get('hi'))
        if (Number.isFinite(lo) && Number.isFinite(hi) && lo <= y && y <= hi) {
          setUserRange({ enabled: true, low: lo, high: hi })
        }
        setSkipped(false)
        setRevealed(true)
      }
    }
  }, [])

  const setTheme = t => {
    setThemeState(t)
    const root = document.documentElement
    if (t === 'auto') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', t)
    try { localStorage.setItem('wdyl-theme', t) } catch { /* ignore */ }
  }
  useThemeColor(theme)

  const handleJumpFile = id => {
    if (id.startsWith('model-summary')) {
      document.getElementById('models')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    setActiveFileId(id)
    setJumpSeq(s => s + 1)
    setTimeout(() => {
      document.getElementById(`file-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
  }

  const themeButton = (
    <button
      type="button"
      className="theme-btn"
      onClick={() => setTheme(nextTheme === sys ? 'auto' : nextTheme)}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
    >
      <ThemeIcon theme={shown} />
    </button>
  )

  return (
    <>
      <a className="skip" href="#main-content">Skip to main content</a>

      {revealed && (
        <header className="topbar">
          <div className="topbar__inner">
            <a className="topbar__title" href="#top">Where Do You Land?</a>
            <div className="topbar__where">
              <nav className="topbar__nav" aria-label="Page sections">
                <a href="#spectrum">Forecasts</a>
                <a href="#shifts">2020 → 2026 Shifts</a>
                <a href="#models">AI Models ({data.models.length})</a>
                <a href="#sources">Sources ({data.people.length + data.models.length})</a>
              </nav>
            </div>
            <div className="topbar__controls">{themeButton}</div>
          </div>
        </header>
      )}

      <main className="page-shell" id="top">
        <header className="hero measure">
          <div className="hero__top">
            <h1 className="hero__title">Where Do You Land?</h1>
            {!revealed && themeButton}
          </div>
          <p className="hero__subtitle">
            Pick a single date for when AI reliably outperforms every human across virtually all computer-based intellectual work.
          </p>
          <div className="hero-sources">
            <div className="hero-sources__row">
              <button
                type="button"
                className="hero-sources__btn"
                aria-expanded={sourcesOpen}
                onClick={() => setSourcesOpen(open => !open)}
              >
                Sources explained
              </button>
              <span className="hero-sources__date">· {DATA_AS_OF_LABEL}</span>
            </div>
            {sourcesOpen && (
              <div className="hero-sources__body">
                <p className="hero__meta">
                  <span>Arthur Devresse</span>
                  <span aria-hidden="true">·</span>
                  <span>{data.people.length} tracked forecasts</span>
                  <span aria-hidden="true">·</span>
                  <span>{data.models.length} cutoff-dated models</span>
                </p>
                <p className="hero__meta">
                  <span>Raw data: <a href="/data/people.json">people.json</a> · <a href="/data/models.json">models.json</a></span>
                  <span aria-hidden="true">·</span>
                  <span>Companion: <a href="https://already-past-us.vercel.app" target="_blank" rel="noopener noreferrer">Already Past Us</a></span>
                </p>
                <div className="hero__legend" role="group" aria-labelledby="legend-label">
                  <span className="hero__legend-label" id="legend-label">Provenance tags:</span>
                  {Object.keys(TAGS).filter(tag => tag !== 'Verified').map(tag => <LegendChip key={tag} tag={tag} />)}
                </div>
              </div>
            )}
          </div>
        </header>

        <div id="main-content">
          {!revealed ? (
            <BlindEntry
              year={userYear}
              setYear={setUserYear}
              range={userRange}
              setRange={setUserRange}
              onReveal={() => {
                setSkipped(false)
                setRevealed(true)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              onSkip={() => {
                setSkipped(true)
                setRevealed(true)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          ) : (
            <>
              <LandingSummary
                userYear={userYear}
                userRange={userRange}
                skipped={skipped}
                people={data.people}
                models={data.models}
                onEdit={() => {
                  setRevealed(false)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
              <TimelineSpectrum
                people={data.people}
                models={data.models}
                userYear={userYear}
                userRange={userRange}
                skipped={skipped}
                onJumpFile={handleJumpFile}
              />
              <ShiftDumbbell
                people={data.people}
                userYear={userYear}
                skipped={skipped}
                onJumpFile={handleJumpFile}
              />
              <ModelElicitation
                models={data.models}
                people={data.people}
                metadata={data.metadata}
                userYear={userYear}
                userRange={userRange}
                skipped={skipped}
                onJumpFile={handleJumpFile}
              />
              <SourceDirectory
                people={data.people}
                models={data.models}
                activeFileId={activeFileId}
                setActiveFileId={setActiveFileId}
                jumpSeq={jumpSeq}
              />
            </>
          )}
        </div>
      </main>

      <footer className="footer">
        <p>Author: Arthur Devresse — Gemini 4 Neon · {DATA_AS_OF_LABEL}</p>
      </footer>
    </>
  )
}
