import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

export const SSR_WIDE = 960
export const SSR_NARROW = 640

export const C = {
  ink: 'var(--ink)',
  ink2: 'var(--ink-2)',
  ink3: 'var(--ink-3)',
  rule: 'var(--rule)',
  grid: 'var(--grid)',
  paper: 'var(--paper)',
  card: 'var(--card)',
  accent: 'var(--accent)',
  accentSoft: 'var(--accent-soft)',
  conversation: 'var(--tag-conversation)',
  verified: 'var(--tag-verified)',
  vendor: 'var(--tag-vendor)',
  estimate: 'var(--tag-estimate)',
  market: 'var(--tag-market)',
  model: 'var(--tag-model)',
  google: 'var(--provider-google)',
  anthropic: 'var(--provider-anthropic)',
  openai: 'var(--provider-openai)',
  xai: 'var(--provider-xai)',
}

export function useWidth(initial = SSR_NARROW) {
  const ref = useRef(null)
  const [width, setWidth] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    setWidth(Math.round(el.getBoundingClientRect().width))
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

export function svgSize(width, height) {
  return { width, height, viewBox: `0 0 ${width} ${height}` }
}

export function Figure({ id, title, subtitle, controls, aside, legend, source, caveat, wide = true, children }) {
  const [ref, width] = useWidth(wide ? SSR_WIDE : SSR_NARROW)
  const bodyEl = (
    <div className="figure__body" ref={ref}>
      {typeof children === 'function' ? children(width) : children}
    </div>
  )
  return (
    <figure className={`figure${wide ? ' figure--wide' : ''}`} id={id ? `fig-${id}` : undefined}>
      {(title || subtitle) && (
        <header className="figure__head">
          {title && <h3 className="figure__title">{title}</h3>}
          {subtitle && <p className="figure__subtitle">{subtitle}</p>}
        </header>
      )}
      {controls && <div className="figure__controls">{controls}</div>}
      {legend && <div className="figure__legend">{legend}</div>}
      {aside ? (
        <div className="figure__split">
          {bodyEl}
          <aside className="figure__aside" aria-label="Chart controls">{aside}</aside>
        </div>
      ) : (
        bodyEl
      )}
      {(caveat || source) && (
        <figcaption className="figure__caption">
          {caveat && <p className="figure__caveat">{caveat}</p>}
          {source && <p className="figure__source">Source: {source}</p>}
        </figcaption>
      )}
    </figure>
  )
}

export function LegendItem({ color, label, shape = 'dot', dashed = false, hollow = false }) {
  return (
    <span className="legend-item">
      <svg width="18" height="12" aria-hidden="true">
        {shape === 'line' && (
          <line x1="1" x2="17" y1="6" y2="6" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '4 3' : undefined} />
        )}
        {shape === 'dot' && (
          <circle cx="9" cy="6" r="4.5" fill={hollow ? 'var(--paper)' : color} stroke={color} strokeWidth={hollow ? 1.8 : 0} />
        )}
        {shape === 'diamond' && (
          <path d="M9 1 L14 6 L9 11 L4 6 Z" fill={hollow ? 'var(--paper)' : color} stroke={hollow ? color : undefined} strokeWidth={hollow ? 1.6 : 0} />
        )}
        {shape === 'square' && (
          <rect x="4" y="1.5" width="10" height="9" rx="1.5" fill={hollow ? 'var(--paper)' : color} stroke={hollow ? color : undefined} strokeWidth={hollow ? 1.6 : 0} />
        )}
        {shape === 'arrow' && (
          <g>
            <line x1="2" x2="14" y1="6" y2="6" stroke={color} strokeWidth="2" />
            <path d="M11 2.5 L15.5 6 L11 9.5" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
      {label}
    </span>
  )
}

export function Tooltip({ x, y, width, children, pinned = false, onClose, focusClose = false, label, closeLabel = 'Close details', className }) {
  const tipRef = useRef(null)
  const closeRef = useRef(null)
  const [topPx, setTopPx] = useState(Math.max(0, (y ?? 0) - 10))

  useEffect(() => {
    if (pinned && focusClose) closeRef.current?.focus()
  }, [pinned, focusClose])

  useLayoutEffect(() => {
    if (x == null || y == null) return
    const el = tipRef.current
    const parent = el?.offsetParent
    if (!el || !parent) {
      setTopPx(Math.max(0, y - 10))
      return
    }
    const tipH = el.offsetHeight || 160
    const parentH = parent.clientHeight || 400
    let nextTop = y - 10
    if (nextTop + tipH > parentH + 8) {
      nextTop = Math.max(0, y - tipH - 12)
    }
    setTopPx(Math.max(0, nextTop))
  }, [x, y, children])

  if (x == null) return null
  const maxW = Math.min(320, width - 8)
  const flip = x > width * 0.54
  const left = flip ? undefined : Math.max(0, Math.min(x + 12, width - maxW))
  const right = flip ? Math.max(0, Math.min(width - x + 12, width - maxW)) : undefined
  const closable = pinned && onClose
  const cls = ['chart-tooltip', pinned && 'chart-tooltip--pinned', closable && 'chart-tooltip--closable', className].filter(Boolean).join(' ')
  return (
    <div
      ref={tipRef}
      className={cls}
      role={pinned ? (label ? 'dialog' : 'group') : 'status'}
      aria-label={pinned ? label : undefined}
      style={{ left, right, top: topPx, maxWidth: maxW }}
    >
      {closable && (
        <button ref={closeRef} type="button" className="chart-tooltip__close" aria-label={closeLabel} onClick={onClose}>
          ×
        </button>
      )}
      {children}
    </div>
  )
}

const NATIVE_ACTIVATION = new Set(['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'])

export function usePinnableTip({ focusOnKeyPin = false } = {}) {
  const owner = useId()
  const [pin, setPin] = useState(null)
  const [hover, setHover] = useState(null)
  const [focus, setFocus] = useState(null)
  const markRef = useRef(null)
  const quietFocus = useRef(false)
  const shown = pin ?? hover ?? focus
  const anyShown = shown != null

  const clear = (returnFocus = false) => {
    const el = markRef.current
    setPin(null)
    setHover(null)
    setFocus(null)
    markRef.current = null
    if (returnFocus && el?.isConnected) {
      quietFocus.current = true
      try { el.focus?.({ preventScroll: true }) } finally { quietFocus.current = false }
    }
  }

  useEffect(() => {
    if (!anyShown) return
    const onKey = e => {
      if (e.key !== 'Escape') return
      if (document.querySelector('.chart-tooltip--pinned .fn[aria-expanded="true"]')) return
      const inTip = document.activeElement?.closest?.('.chart-tooltip')
      clear(Boolean(inTip))
    }
    const onDown = e => {
      if (!pin) return
      const t = e.target
      if (t?.closest?.('.chart-tooltip, .fn-pop')) return
      if (t?.closest?.('[data-tip-owner]')?.getAttribute('data-tip-owner') === owner) return
      clear(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  })

  const toggle = (entry, el, byKey) => {
    if (pin && pin.key === entry.key) {
      clear(false)
      return
    }
    markRef.current = el
    setPin({ ...entry, byKey })
  }

  const bind = (key, datum, { label } = {}) => {
    const entry = { key, datum, label }
    const same = s => s && s.key === key
    return {
      role: 'button',
      tabIndex: 0,
      'data-tip-owner': owner,
      'aria-expanded': Boolean(pin && pin.key === key),
      onPointerEnter: e => { if (e.pointerType !== 'touch') setHover(entry) },
      onPointerLeave: e => { if (e.pointerType !== 'touch') setHover(h => (same(h) ? null : h)) },
      onFocus: () => { if (!quietFocus.current) setFocus(entry) },
      onBlur: () => setFocus(f => (same(f) ? null : f)),
      onClick: e => toggle(entry, e.currentTarget, e.detail === 0),
      onKeyDown: e => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        if (NATIVE_ACTIVATION.has(e.currentTarget.tagName)) return
        e.preventDefault()
        toggle(entry, e.currentTarget, true)
      },
    }
  }

  return {
    active: shown?.key ?? null,
    datum: shown?.datum ?? null,
    pinned: pin != null,
    bind,
    clear,
    tipProps: {
      pinned: pin != null,
      onClose: () => clear(true),
      focusClose: pin?.byKey && focusOnKeyPin ? `pin:${pin.key}` : false,
      label: pin?.label,
    },
  }
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          className={o.value === value ? 'is-active' : ''}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
