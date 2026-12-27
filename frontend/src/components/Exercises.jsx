import { useEffect, useState } from 'react'
import api from '../api/axios'
import runTests from '../lib/runTests'
import { errorMessage, showError } from '../lib/errors'
import { ErrorState } from './Feedback'

const LABEL = { mcq: 'Multiple choice', output: 'Predict the output', debug: 'Debugging', code: 'Coding', scenario: 'Scenario' }

export default function Exercises({ lectureId, onAskMizu }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  const create = async () => {
    setCreating(true)
    try {
      const { data } = await api.post(`/learning/lecture/${lectureId}/exercises`, null, { timeout: 90000 })
      setItems(data.exercises)
    } catch (err) {
      showError(err, 'Could not create the practice questions.')
    } finally {
      setCreating(false)
    }
  }

  const load = () => {
    setError('')
    api.get(`/learning/lecture/${lectureId}/exercises`)
      .then(({ data }) => setItems(data.exercises))
      .catch(err => setError(errorMessage(err, 'Could not load the exercises.')))
  }
  useEffect(load, [lectureId])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!items) return null
  if (!items.length) return (
    <section className="glass-card p-5 mb-6 flex flex-wrap items-center gap-3">
      <div className="flex-1 min-w-[12rem]">
        <h2 className="font-serif text-lg font-semibold">Practice</h2>
        <p className="text-xs text-muted">Get questions on this lecture. It takes a few seconds the first time.</p>
      </div>
      <button onClick={create} disabled={creating} className="btn-primary px-5 py-2 text-sm disabled:opacity-60">
        {creating ? 'Preparing…' : 'Start practice'}
      </button>
    </section>
  )

  return (
    <section aria-labelledby="practice-title" className="mb-6">
      <h2 id="practice-title" className="font-serif text-lg font-semibold mb-1">Practice</h2>
      <p className="text-xs text-muted mb-4">
        Your first try counts toward mastery. Retries count again after 20 hours, and not straight after seeing a solution or asking Mizu.
      </p>
      <div className="space-y-4">
        {items.map((e, i) => <Exercise key={e.id} number={i + 1} exercise={e} onAskMizu={onAskMizu} />)}
      </div>
    </section>
  )
}

export function Exercise({ exercise: e, number, onAskMizu }) {
  const [choice, setChoice] = useState(null)
  const [text, setText] = useState(e.starter || '')
  const [result, setResult] = useState(null)
  const [tests, setTests] = useState(null)
  const [solution, setSolution] = useState(null)
  const [busy, setBusy] = useState(false)
  const [score, setScore] = useState(e.score)

  const ready = e.options ? choice !== null : text.trim().length > 0

  const check = async () => {
    setBusy(true)
    try {
      let answer = e.options ? { choice } : { output: text }
      if (e.tests) {
        const run = await runTests(text, e.tests)
        setTests(run)
        answer = { code: text, passed: run.map(r => r.passed) }
      }
      const { data } = await api.post(`/learning/exercises/${e.id}/attempt`, answer)
      setResult(data)
      if (data.counted) setScore(data.score)
    } catch (err) {
      showError(err, 'Could not check your answer.')
    } finally {
      setBusy(false)
    }
  }

  const reveal = async () => {
    try {
      const { data } = await api.post(`/learning/exercises/${e.id}/reveal`)
      setSolution(data)
    } catch (err) {
      showError(err, 'Could not load the solution.')
    }
  }

  return (
    <article className="glass-card p-5">
      <div className="flex flex-wrap items-center gap-2 mb-3 text-[11px]">
        <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent">{LABEL[e.type]}</span>
        <span className="text-muted">{e.concept} · {e.difficulty}</span>
        {score !== null && score !== undefined && (
          <span className={`ml-auto ${score === 100 ? 'text-teal' : 'text-warn'}`}>Last counted: {score}%</span>
        )}
      </div>
      <p className="text-sm font-medium mb-3">{number}. {e.prompt}</p>
      {e.code && <pre className="bg-black/50 border border-border rounded-lg p-3 mb-3 text-xs font-mono overflow-x-auto"><code>{e.code}</code></pre>}

      {e.options ? (
        <fieldset className="space-y-2">
          <legend className="sr-only">Choose one answer</legend>
          {e.options.map((option, i) => (
            <label key={option} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer text-sm focus-within:ring-2 focus-within:ring-accent
              ${choice === i ? 'border-accent/60 bg-accent/10' : 'border-border text-muted hover:text-white'}`}>
              <input type="radio" name={`exercise-${e.id}`} checked={choice === i} onChange={() => { setChoice(i); setResult(null) }} className="mt-1 accent-[#d13a97]" />
              <span className="font-mono text-xs leading-relaxed">{option}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <textarea
          aria-label={e.tests ? 'Your code' : 'Expected output'}
          value={text} onChange={ev => { setText(ev.target.value); setResult(null); setTests(null) }}
          rows={e.tests ? Math.max(6, text.split('\n').length + 1) : 4} spellCheck={false}
          placeholder={e.tests ? '' : 'Type the output, one line per printed line'}
          className="form-input font-mono text-xs resize-y"
        />
      )}

      {tests && (
        <ul className="mt-3 space-y-1 text-xs font-mono" aria-label="Test results">
          {tests.map(t => (
            <li key={t.call} className={t.passed ? 'text-teal' : 'text-danger'}>
              {t.passed ? '✓' : '✗'} {t.call} → {t.passed ? t.expected : `${t.got} (expected ${t.expected})`}
            </li>
          ))}
        </ul>
      )}

      <div aria-live="polite">
        {result && (
          <div className={`mt-3 p-3 rounded-lg text-sm ${result.correct ? 'bg-teal/10' : 'bg-warn/10'}`}>
            <p className="font-semibold">{result.correct ? 'Correct.' : e.tests ? `${result.score}% of tests pass.` : 'Not yet.'}</p>
            <p className="text-muted mt-1">{result.correct ? result.explanation : `Hint: ${result.hint}`}</p>
            {!result.counted && <p className="text-xs text-muted2 mt-1">Practice retry: mastery is unchanged.</p>}
          </div>
        )}
        {solution && (
          <div className="mt-3 p-3 rounded-lg border border-border text-sm">
            <pre className="font-mono text-xs whitespace-pre-wrap">{solution.solution}</pre>
            <p className="text-muted mt-2">{solution.explanation}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        <button onClick={check} disabled={!ready || busy} className="btn-primary px-5 py-2 text-sm disabled:opacity-50">
          {busy ? 'Checking…' : e.tests ? 'Run tests' : 'Check answer'}
        </button>
        {onAskMizu && <button onClick={() => onAskMizu(e)} className="btn-ghost px-4 py-2 text-sm">Ask Mizu for a hint</button>}
        {result && !result.correct && !solution && <button onClick={reveal} className="btn-ghost px-4 py-2 text-sm">Show solution</button>}
      </div>
      {e.tests && <p className="text-[11px] text-muted2 mt-2">Tests run in your browser.</p>}
    </article>
  )
}
