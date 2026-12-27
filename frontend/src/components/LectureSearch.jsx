import { useEffect, useState } from 'react'
import api from '../api/axios'
import { errorMessage } from '../lib/errors'
import { ErrorState } from './Feedback'
import Select from './Select'

export const NO_FILTERS = { q: '', language: '', difficulty: '', bookmarked: '' }
export const isFiltering = (f) => Object.values(f).some(Boolean)

export function SearchControls({ filters, languages, onChange }) {
  const set = (key, value) => onChange({ ...filters, [key]: value })
  return (
    <div className="space-y-3 mb-8" role="search">
      <input type="search" value={filters.q} onChange={e => set('q', e.target.value)} maxLength={100}
        aria-label="Search lectures" placeholder="Search lectures and topics, e.g. closures, joins, flexbox" className="form-input" />
      <div className="flex flex-wrap gap-2 items-center">
        <Select label="Course" value={filters.language} onChange={v => set('language', v)} className="!w-48 !py-2"
          options={[{ value: '', label: 'All courses' }, ...languages.map(l => ({ value: l.id, label: l.name }))]} />
        <Select label="Difficulty" value={filters.difficulty} onChange={v => set('difficulty', v)} className="!w-44 !py-2"
          options={[{ value: '', label: 'All levels' }, ...['beginner', 'intermediate', 'advanced'].map(d => ({ value: d, label: d[0].toUpperCase() + d.slice(1) }))]} />
        <button aria-pressed={Boolean(filters.bookmarked)} onClick={() => set('bookmarked', filters.bookmarked ? '' : '1')}
          className={`text-sm px-3 py-2 rounded-lg border ${filters.bookmarked ? 'border-accent text-white bg-accent/10' : 'border-border text-muted'}`}>Bookmarked</button>
        {isFiltering(filters) && <button onClick={() => onChange(NO_FILTERS)} className="text-xs text-muted underline">Clear</button>}
      </div>
    </div>
  )
}

export function SearchResults({ filters, onOpenLecture }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const key = JSON.stringify(filters)

  useEffect(() => { setPage(1) }, [key])
  useEffect(() => {
    let live = true
    // Wait for a pause in typing, and ignore replies to older searches
    const timer = setTimeout(() => {
      const params = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, v]) => v))
      api.get('/paths/search', { params })
        .then(r => { if (live) { setData(r.data); setError('') } })
        .catch(err => { if (live) setError(errorMessage(err, 'Search failed.')) })
    }, 250)
    return () => { live = false; clearTimeout(timer) }
  }, [key, page, retry])

  if (error) return <ErrorState message={error} onRetry={() => setRetry(n => n + 1)} />
  if (!data) return <p className="text-muted" role="status">Searching…</p>
  const pages = Math.max(1, Math.ceil(data.total / data.page_size))

  return (
    <div>
      <p className="text-xs text-muted mb-3" role="status">{data.total} {data.total === 1 ? 'lecture' : 'lectures'} found</p>
      <ul className="space-y-2">
        {data.results.map(l => (
          <li key={l.id}>
            <button onClick={() => onOpenLecture(l.id, l.language_id)} className="glass-card w-full text-left p-4 hover:border-accent/40">
              <span className="block text-sm font-medium">{l.bookmarked ? '★ ' : ''}{l.title}</span>
              <span className="block text-xs text-muted mt-1 capitalize">
                {l.language_name} · {l.difficulty_level}{l.completed ? ' · read' : ''}
              </span>
              {l.snippet && <span className="block text-xs text-muted2 mt-1 truncate">…{l.snippet.replace(/[#*`\n]+/g, ' ')}…</span>}
            </button>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center gap-3 mt-4 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-ghost px-3 py-1.5 disabled:opacity-40">Previous</button>
          <span className="text-muted">Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  )
}
