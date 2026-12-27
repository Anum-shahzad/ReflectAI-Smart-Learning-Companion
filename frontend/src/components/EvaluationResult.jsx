const VERDICT = {
  met:       { label: 'Covered',  cls: 'text-teal' },
  partial:   { label: 'Partly',   cls: 'text-warn' },
  missing:   { label: 'Missing',  cls: 'text-muted' },
  incorrect: { label: 'Incorrect', cls: 'text-danger' },
}

// Used for a new result and for one opened from history
export default function EvaluationResult({ result }) {
  const note = [
    !result.grounded && 'General AI feedback, not checked against course material. It does not count toward mastery.',
    result.repeated && 'You sent this answer before, so this is the same result.',
    result.grounded && result.counted === false && 'Practice retry: mastery is unchanged for 20 hours after your last try.',
  ].filter(Boolean).join(' ')

  return (
    <div>
      {note && <p className="text-xs text-muted mb-4">{note}</p>}

      <div className="grid grid-cols-3 gap-2 md:gap-3 mb-4">
        {[['Accuracy', result.accuracy], ['Clarity', result.clarity], ['Depth', result.depth]].map(([label, value]) => (
          <div key={label} className="glass-card p-3 md:p-5">
            <div className="text-[10px] md:text-xs text-muted uppercase tracking-widest mb-2">{label}</div>
            <span className="font-serif text-2xl md:text-4xl font-semibold">{value}</span>
            <span className="text-muted text-xs ml-1">/100</span>
          </div>
        ))}
      </div>

      {result.criteria?.length > 0 && (
        <ul className="space-y-3 mb-4">
          {result.criteria.map(c => (
            <li key={c.objective} className="glass-card p-4">
              <div className="flex gap-3 justify-between text-sm font-medium">
                <span>{c.objective}</span>
                <span className={`shrink-0 text-xs ${VERDICT[c.verdict].cls}`}>{VERDICT[c.verdict].label}</span>
              </div>
              {c.evidence && <p className="text-xs text-muted mt-2">You wrote: “{c.evidence}”</p>}
              {c.comment && <p className="text-sm text-muted mt-1">{c.comment}</p>}
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-accent text-xs">Compare with a reference explanation</summary>
                <p className="text-muted mt-2">{c.reference}</p>
              </details>
            </li>
          ))}
        </ul>
      )}

      {!result.criteria && result.missing_concepts?.length > 0 && (
        <div className="glass-card p-4 mb-4">
          <h3 className="text-xs text-muted uppercase tracking-widest mb-2">Missing concepts</h3>
          {result.missing_concepts.map(c => <span key={c} className="concept-tag-missing">{c}</span>)}
        </div>
      )}
      {result.misconceptions?.length > 0 && (
        <div className="glass-card p-4 mb-4">
          <h3 className="text-xs text-muted uppercase tracking-widest mb-2">Misconceptions</h3>
          {result.misconceptions.map(c => <span key={c} className="concept-tag-misconception">{c}</span>)}
        </div>
      )}

      {result.academic_feedback && (
        <div className="glass-card p-5 mb-4">
          <h3 className="text-xs text-muted uppercase tracking-widest mb-3">Feedback</h3>
          <p className="text-sm leading-relaxed border-l-2 border-accent pl-4">{result.academic_feedback}</p>
          {result.revision_notes?.length > 0 && (
            <ul className="mt-4 space-y-1 text-sm text-muted list-disc pl-5">
              {result.revision_notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
