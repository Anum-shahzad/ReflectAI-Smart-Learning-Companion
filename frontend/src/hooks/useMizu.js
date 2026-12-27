import api from '../api/axios'
// useMizu.js — custom hook
// Any component can call mizuReact(trigger, data) to make Mizu speak.
// MizuFloat subscribes to the same event bus to receive and display the line.
//
// Architecture: a tiny in-memory event emitter on window.__mizuBus
// This avoids prop-drilling through the entire component tree.

// ─── Event bus (initialised once) ────────────────────────────────────────────
if (typeof window !== 'undefined' && !window.__mizuBus) {
  window.__mizuBus = {
    _listeners: [],
    emit(event) {
      this._listeners.forEach(fn => fn(event))
    },
    on(fn) {
      this._listeners.push(fn)
      return () => { this._listeners = this._listeners.filter(f => f !== fn) }
    },
  }
}

// Frequent reactions use written lines so they don't spend the Groq quota
const LINES = {
  tab_switch:        ["Prove it then.", "Look who's studying.", "Back already?", "Okay, show me."],
  idle_short:        ["Still there?", "Thinking or napping?", "I'm waiting."],
  idle_long:         ["Did you leave me?", "This silence is loud.", "Hello? Brain?"],
  typing_active:     ["Keep going.", "Okay, I see you.", "Cooking something?"],
  typing_stopped:    ["Don't stop now.", "Stuck? Say it simply.", "Finish that thought."],
  mizu_toggle_hover: ["Wow. Fine. Whatever.", "Rude.", "Betrayal.", "So you don't love me."],
}
const AI_TRIGGERS = ['eval_result', 'notes_generated']

async function getLine(trigger, data) {
  if (!AI_TRIGGERS.includes(trigger)) {
    const list = LINES[trigger] || LINES.tab_switch
    return list[Math.floor(Math.random() * list.length)]
  }
  const { data: res } = await api.post('/mizu/react', { trigger, data })
  return res.line
}

// ─── mizuReact: call this from anywhere ──────────────────────────────────────
// trigger: string key (eval_result, notes_generated, tab_switch, idle_short, etc.)
// data:    object with context (scores, topic, tab, etc.)
export async function mizuReact(trigger, data = {}) {
  try {
    const line = await getLine(trigger, data)
    if (!line) return

    const avg = data.avg ?? Math.round((data.accuracy + data.clarity + data.depth) / 3)

    // Determine mood from trigger
    const moodMap = {
      eval_result:    avg >= 70 ? 'impressed' : avg >= 40 ? 'concerned' : 'judgy',
      notes_generated: 'encouraging',
      tab_switch:     'idle',
      idle_short:     'concerned',
      idle_long:      'judgy',
      typing_active:  'encouraging',
      typing_stopped: 'concerned',
      mizu_toggle_hover: 'concerned',
    }
    const mood = moodMap[trigger] || 'idle'

    // Emit to MizuFloat
    if (window.__mizuBus) {
      window.__mizuBus.emit({ line, mood, trigger })
    }

  } catch (err) {
    // Silent fail — never break the app over a Mizu line
    console.warn('Mizu react failed silently:', err.message)
  }
}

// ─── useMizuListener: used inside MizuFloat to receive events ────────────────
import { useEffect } from 'react'

export function useMizuListener(callback) {
  useEffect(() => {
    if (!window.__mizuBus) return
    const unsub = window.__mizuBus.on(callback)
    return unsub
  }, [callback])
}
