import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { errorMessage, showError } from '../lib/errors'
import Markdown from './Markdown'

// Mizu beside the lecture. The server adds the lecture and the student's record to each question.
export default function TutorPanel({ lecture, exercise, onClearExercise, onClose }) {
  const [messages, setMessages] = useState([])
  const [conversationId, setConversationId] = useState(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const inputRef = useRef(null)
  const endRef = useRef(null)

  // Carry on the latest conversation about this lecture
  useEffect(() => {
    let live = true
    api.get('/chat/conversations', { params: { lecture_id: lecture.id } })
      .then(async ({ data }) => {
        const latest = data.conversations[0]
        if (!latest) return
        const res = await api.get('/chat/history', { params: { conversation_id: latest.id } })
        if (live) { setConversationId(latest.id); setMessages(res.data.history.map(h => ({ role: h.role, content: h.message }))) }
      })
      .catch(err => showError(err, 'Could not load your earlier questions.'))
      .finally(() => { if (live) setReady(true) })
    return () => { live = false }
  }, [lecture.id])

  useEffect(() => { if (!loading) inputRef.current?.focus() }, [ready, exercise, loading])
  // Listen on the window: focus can leave the panel when a button disables itself
  useEffect(() => {
    const opener = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); opener?.focus?.() }
  }, [])
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'end' }) }, [messages, loading])

  const send = async (text) => {
    const message = text.trim()
    if (!message || loading || !ready) return
    setMessages(m => [...m, { role: 'user', content: message }])
    setInput('')
    setLoading(true)
    try {
      const { data } = await api.post('/chat', {
        message, conversation_id: conversationId, lecture_id: lecture.id, exercise_id: exercise?.id,
      })
      setConversationId(data.conversation_id)
      setMessages(m => [...m, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setMessages(m => m.slice(0, -1))
      setInput(message)
      showError(err, 'Mizu could not answer. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const starters = exercise
    ? ['Give me a hint', 'What concept is this testing?']
    : ['Explain the main idea simply', 'Show me a new example', 'Quiz me on what I got wrong']

  return (
    <div role="dialog" aria-label="Ask Mizu about this lecture"
      className="fixed inset-y-0 right-0 z-[10000] w-full sm:w-[420px] bg-card border-l border-border flex flex-col shadow-2xl">
      <header className="flex items-center gap-2 p-4 border-b border-border">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-sm">Ask Mizu</h2>
          <p className="text-xs text-muted truncate">{lecture.title}</p>
        </div>
        <button onClick={() => { setMessages([]); setConversationId(null) }} className="text-xs text-muted hover:text-white px-2 py-1">New chat</button>
        <button onClick={onClose} aria-label="Close Mizu" className="text-muted hover:text-white px-2 py-1">✕</button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm" aria-live="polite">
        {ready && messages.length === 0 && (
          <p className="text-muted">Ask about this lecture. Mizu can see it, along with what you have got wrong so far.</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`rounded-xl px-3 py-2 ${m.role === 'user' ? 'bg-accent/20 ml-8' : 'bg-bg border border-border mr-4'}`}>
            {m.role === 'assistant' ? <Markdown>{m.content}</Markdown> : <span className="whitespace-pre-wrap">{m.content}</span>}
          </div>
        ))}
        {loading && <p className="text-muted animate-pulse-dot">Mizu is thinking…</p>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-border p-3">
        {exercise && (
          <p className="text-xs text-warn mb-2 flex gap-2">
            <span className="flex-1 truncate">About: {exercise.prompt}</span>
            <button onClick={onClearExercise} className="text-muted hover:text-white">Remove</button>
          </p>
        )}
        <div className="flex flex-wrap gap-1.5 mb-2">
          {starters.map(s => (
            <button key={s} onClick={() => send(s)} disabled={loading || !ready}
              className="text-xs px-2.5 py-1 rounded-full border border-border text-muted hover:text-white disabled:opacity-50">{s}</button>
          ))}
        </div>
        <form onSubmit={e => { e.preventDefault(); send(input) }} className="flex gap-2">
          <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)} maxLength={4000}
            aria-label="Your question" placeholder="Your question…" className="form-input flex-1" />
          <button type="submit" disabled={loading || !input.trim()} className="btn-primary px-4 py-2 disabled:opacity-50">Send</button>
        </form>
      </div>
    </div>
  )
}
