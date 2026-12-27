import { useEffect, useState } from 'react'
import api from '../api/axios'
import { errorMessage } from '../lib/errors'
import { STATUS } from '../lib/status'
import { ErrorState } from './Feedback'

export default function Mastery({ onOpenLecture }) {
  const [mastery, setMastery] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    setError('')
    api.get('/learning/overview')
      .then(r => setMastery(r.data.mastery))
      .catch(err => setError(errorMessage(err, 'Could not load topic mastery.')))
  }
  useEffect(load, [])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!mastery) return <p className="text-muted mb-8" role="status">Loading topic mastery…</p>

  return (
    <section className="mb-8">
      <h2 className="font-semibold mb-1">Topic mastery</h2>
      <p className="text-xs text-muted mb-3">From counted exercises, quizzes and lecture evaluations. Reading a lecture does not change it.</p>
      {mastery.length === 0 && <div className="glass-card p-5 text-sm text-muted">No evidence yet. Try the practice under a lecture, or explain one back.</div>}
      <ul className="space-y-2">
        {mastery.map(m => (
          <li key={m.lectureId}>
            <button onClick={() => onOpenLecture(m.lectureId, m.language_id)} className="glass-card w-full text-left p-4 hover:border-accent/40">
              <span className="flex flex-wrap items-center gap-2">
                <span className="flex-1 text-sm font-medium">{m.title} <span className="text-muted font-normal">· {m.language}</span></span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS[m.status].cls}`}>{STATUS[m.status].label}</span>
                {m.status !== 'not_enough' && <span className="text-sm font-mono">{m.score}%</span>}
              </span>
              {m.improvement && (
                <span className="block text-xs text-muted mt-1">
                  Items retried on a later day: {m.improvement.from}% → {m.improvement.to}%
                </span>
              )}
              {m.weak.length > 0 && <span className="block text-xs text-warn mt-1">Work on: {m.weak.slice(0, 3).join(', ')}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
