import { ErrorState } from './Feedback'
import { errorMessage } from '../lib/errors'
import { useState, useEffect } from 'react'
import api from '../api/axios'
import EvaluationResult from './EvaluationResult'

export default function History({ onRetry }) {
  const [openId, setOpenId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    api.get('/evaluate/history')
      .then(({ data }) => setHistory(data.history))
      .catch((err) => setError(errorMessage(err, 'Failed to load history')))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const toggle = async (id) => {
    if (openId === id) return setOpenId(null)
    setOpenId(id)
    setDetail(null)
    try {
      const { data } = await api.get(`/evaluate/${id}`)
      setDetail(data)
    } catch (err) {
      setError(errorMessage(err, 'Could not open this evaluation'))
    }
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-1">Evaluation History</h1>
      <p className="text-muted text-sm mb-8">Review your past submissions and track progress</p>

      {loading && (
        <div className="flex items-center gap-3 text-muted">
          <div className="w-5 h-5 border-2 border-border border-t-accent rounded-full animate-spin" />
          Loading...
        </div>
      )}

      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && history.length === 0 && (
          <div className="glass-card p-16 text-center" data-mizu-perch="history-main">
          <div className="text-4xl mb-4">📭</div>
          <div className="text-muted font-medium">No evaluations yet</div>
          <div className="text-muted2 text-sm mt-1">Go to Evaluate to submit your first concept</div>
        </div>
      )}

      <div className="space-y-2.5">
        {history.map(item => {
          const avg = Math.round((item.accuracy_score + item.clarity_score + item.depth_score) / 3)
          const badgeCls = avg >= 80 ? 'text-teal bg-teal/10'
                         : avg >= 65 ? 'text-warn bg-warn/10'
                                     : 'text-danger bg-danger/10'
          return (
            <div key={item.id}>
            <button onClick={() => toggle(item.id)} aria-expanded={openId === item.id}
                 className="glass-card w-full text-left px-4 md:px-6 py-4 flex flex-wrap gap-2 items-center justify-between
                            hover:border-muted2 transition-all duration-200">
              <div>
                <div className="font-semibold text-sm mb-1">{item.topic}</div>
                <div className="text-xs text-muted2 font-mono">
                  {new Date(item.created_at).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric'
                  })}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex gap-1.5 text-xs font-mono text-muted2">
                  <span title="Accuracy">{item.accuracy_score}</span>
                  <span>·</span>
                  <span title="Clarity">{item.clarity_score}</span>
                  <span>·</span>
                  <span title="Depth">{item.depth_score}</span>
                </div>
                <span className={`text-xs font-bold font-mono px-2.5 py-1 rounded-md ${badgeCls}`}>
                  Avg {avg}
                </span>
              </div>
            </button>
            {openId === item.id && (
              <div className="pt-3 pb-4">
                {!detail || detail.id !== item.id ? <p className="text-muted text-sm">Loading…</p> : (
                  <>
                    <div className="glass-card p-4 mb-3">
                      <h3 className="text-xs text-muted uppercase tracking-widest mb-2">What you wrote</h3>
                      <p className="text-sm whitespace-pre-wrap">{detail.explanation}</p>
                    </div>
                    <EvaluationResult result={{ ...detail, accuracy: detail.accuracy_score, clarity: detail.clarity_score, depth: detail.depth_score, counted: undefined }} />
                    {detail.lecture_id && <button onClick={() => onRetry(detail.lecture_id)} className="btn-primary px-5 py-2 text-sm">Explain it again</button>}
                  </>
                )}
              </div>
            )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
