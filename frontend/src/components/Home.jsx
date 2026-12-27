import { useEffect, useState } from 'react'
import api from '../api/axios'
import { errorMessage } from '../lib/errors'
import { STATUS } from '../lib/status'
import { ErrorState } from './Feedback'

const ACTION = { review: 'Review', strengthen: 'Strengthen', practise: 'Practise', continue: 'Continue', next: 'Up next', start: 'Start here' }

export default function Home({ name, onOpenLecture, onBrowse }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    setError('')
    api.get('/learning/overview')
      .then(r => setData(r.data))
      .catch(err => setError(errorMessage(err, 'Could not load your study plan.')))
  }
  useEffect(load, [])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return <p className="text-muted" role="status">Loading your study plan…</p>

  const needsReview = data.mastery.filter(m => m.status === 'needs_review').length
  const strong = data.mastery.filter(m => m.status === 'strong').length
  const practised = data.mastery.length

  return (
    <div className="max-w-3xl" data-mizu-perch="home-main">
      <h1 className="font-serif text-2xl font-semibold mb-1">Hi {name}</h1>
      <p className="text-muted text-sm mb-6">
        {data.mastery.length
          ? `${practised} ${practised === 1 ? 'topic' : 'topics'} practised: ${strong} strong, ${needsReview} to review.`
          : 'Read a lecture, try its practice, and this page will show what to work on.'}
      </p>

      <h2 className="font-semibold mb-3">What to do next</h2>
      <div className="space-y-2 mb-8">
        {data.recommendations.map(r => (
          <button key={r.lecture_id} onClick={() => onOpenLecture(r.lecture_id, r.language_id)}
            className="glass-card w-full text-left p-4 hover:border-accent/40 focus-visible:ring-2 focus-visible:ring-accent">
            <span className="text-[11px] uppercase tracking-widest text-accent">{ACTION[r.type]} · {r.language}</span>
            <span className="block font-medium text-sm mt-1">{r.title}</span>
            <span className="block text-xs text-muted mt-1">{r.reason}</span>
          </button>
        ))}
        {data.recommendations.length === 0 && <p className="text-sm text-muted">Nothing is waiting. Pick any lecture to keep going.</p>}
        <button onClick={onBrowse} className="btn-ghost px-4 py-2 text-sm">Browse all lectures</button>
      </div>

      {data.bookmarks.length > 0 && (
        <>
          <h2 className="font-semibold mb-3">Bookmarked</h2>
          <div className="grid sm:grid-cols-2 gap-2 mb-8">
            {data.bookmarks.map(b => (
              <button key={b.lecture_id} onClick={() => onOpenLecture(b.lecture_id, b.language_id)} className="glass-card text-left p-3 hover:border-accent/40">
                <span className="block text-sm">{b.title}</span>
                <span className="block text-xs text-muted">{b.language}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {data.mastery.length > 0 && (
        <>
          <h2 className="font-semibold mb-3">Recently practised</h2>
          <ul className="space-y-2">
            {data.mastery.slice(0, 4).map(m => (
              <li key={m.lectureId}>
                <button onClick={() => onOpenLecture(m.lectureId, m.language_id)} className="w-full flex items-center gap-3 text-left text-sm py-1 hover:text-accent">
                  <span className="flex-1">{m.title} <span className="text-muted">· {m.language}</span></span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS[m.status].cls}`}>{STATUS[m.status].label}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
