import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// A dropdown in the app's own style. The browser's list can't be themed.
export default function Select({ label, value, options, onChange, disabled, className = '' }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [box, setBox] = useState(null)
  const button = useRef(null)
  const listRef = useRef(null)
  const id = useId()
  const selected = options.find(o => String(o.value) === String(value)) || options[0]

  const show = () => {
    setActive(Math.max(0, options.indexOf(selected)))
    setOpen(true)
  }
  const choose = (option) => {
    setOpen(false)
    if (option && String(option.value) !== String(value)) onChange(String(option.value))
  }

  // Drawn on the page body so cards can't clip it, and kept under its button
  useEffect(() => {
    if (!open) return
    const place = () => {
      const r = button.current.getBoundingClientRect()
      const below = window.innerHeight - r.bottom - 12
      const up = below < 200 && r.top > below
      const width = Math.min(Math.max(r.width, 180), window.innerWidth - 16)
      setBox({
        width, left: Math.min(r.left, window.innerWidth - width - 8),
        maxHeight: Math.min(288, up ? r.top - 12 : below),
        ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
      })
    }
    const outside = (e) => { if (!button.current.contains(e.target) && !listRef.current?.contains(e.target)) setOpen(false) }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    document.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])

  useEffect(() => { if (open) listRef.current?.children[active]?.scrollIntoView?.({ block: 'nearest' }) }, [open, active, box])

  const onKeyDown = (e) => {
    const move = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1 }
    if (e.key in move) {
      e.preventDefault()
      if (!open) return show()
      setActive(Math.min(options.length - 1, Math.max(0, move[e.key])))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      open ? choose(options[active]) : show()
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false)
    } else if (e.key.length === 1) {
      // Typing a letter jumps to the next option that starts with it
      const from = open ? active : options.indexOf(selected)
      const order = [...options.keys()].map(i => (from + 1 + i) % options.length)
      const hit = order.find(i => options[i].label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (hit !== undefined) { setActive(hit); setOpen(true) }
    }
  }

  return (
    <>
      <button type="button" ref={button} role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open}
        aria-controls={open ? id : undefined} aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled} onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}
        className={`form-input flex items-center justify-between gap-3 text-left disabled:opacity-50 ${open ? 'border-accent' : ''} ${className}`}>
        <span className="truncate">{selected?.label}</span>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      </button>
      {open && box && createPortal(
        <ul id={id} ref={listRef} role="listbox" aria-label={label} style={box}
          className="fixed z-[10001] overflow-y-auto bg-card border border-border rounded-xl p-1 shadow-2xl shadow-black/60">
          {options.map((o, i) => (
            <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={o === selected}
              onPointerEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => choose(o)}
              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm cursor-pointer
                ${i === active ? 'bg-accent/15 text-white' : 'text-muted'}`}>
              <span>{o.label}</span>
              {o === selected && <span aria-hidden="true" className="text-accent">✓</span>}
            </li>
          ))}
        </ul>, document.body)}
    </>
  )
}
