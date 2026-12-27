import { ErrorState } from './Feedback'
import { errorMessage, showError } from '../lib/errors'
import { iconUrl } from '../icons'
import Markdown from './Markdown'
import Exercises from './Exercises'
import TutorPanel from './TutorPanel'
import { useState, useEffect } from 'react'
import api from '../api/axios'

const optionText = (quiz, id, letter) =>
  quiz.questions.find(q => q.id === id)?.[`option_${letter.toLowerCase()}`] || letter

// ── Main component ───────────────────────────────────────────────────────────
export default function LectureViewer({ lectureId, onBack, onNavigateLecture, onExplain }) {
  const [lecture,    setLecture]    = useState(null)
  const [siblings,   setSiblings]   = useState([])   // all lectures in this language
  const [prev,       setPrev]       = useState(null)
  const [next,       setNext]       = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [completing, setCompleting] = useState(false)

  // Quiz state
  const [quizPrompt, setQuizPrompt] = useState(false)  // show "take a quiz?" banner
  const [showQuiz,   setShowQuiz]   = useState(false)
  const [loadError,  setLoadError]  = useState('')
  const [quiz,       setQuiz]       = useState(null)
  const [answers,    setAnswers]    = useState({})
  const [result,     setResult]     = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [tutorOpen,  setTutorOpen]  = useState(false)
  const [exercise,   setExercise]   = useState(null) // the one Mizu is being asked about
  const langId = lecture?.language_id

  // Reset and load whenever lectureId changes
  useEffect(() => {
    setShowQuiz(false)
    setQuizPrompt(false)
    setQuiz(null)
    setResult(null)
    setAnswers({})
    fetchLecture()
  }, [lectureId])

  // Load sibling list for sidebar whenever langId changes
  useEffect(() => {
    if (langId) fetchSiblings()
  }, [langId])

  const fetchLecture = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get(`/paths/lecture/${lectureId}`)
      setLecture(data.lecture)
      setPrev(data.prev)
      setNext(data.next)
      // Show quiz prompt at bottom if this lecture has a quiz
      if (data.lecture?.quiz_id) setQuizPrompt(true)
    } catch (err) {
      setLecture(null)
      setLoadError(errorMessage(err, 'Could not load this lecture.'))
    }
    finally { setLoading(false) }
  }

  const fetchSiblings = async () => {
    try {
      const { data } = await api.get(`/paths/${langId}/lectures`)
      setSiblings(data.lectures || [])
    } catch (err) {
      showError(err, 'Could not load the lecture list.')
    }
  }

  const markComplete = async () => {
    setCompleting(true)
    try {
      await api.post(`/paths/lecture/${lectureId}/complete`)
      setLecture(l => ({ ...l, completed: true }))
      setSiblings(s => s.map(lec => lec.id === lectureId ? { ...lec, completed: true } : lec))
    } catch (err) {
      showError(err, 'Could not mark this lecture complete.')
    }
    finally { setCompleting(false) }
  }

  const toggleBookmark = async () => {
    const on = !lecture.bookmarked
    try {
      await api[on ? 'put' : 'delete'](`/paths/lecture/${lectureId}/bookmark`)
      setLecture(l => ({ ...l, bookmarked: on }))
    } catch (err) {
      showError(err, 'Could not update your bookmark.')
    }
  }

  const askMizu = (about = null) => { setExercise(about); setTutorOpen(true) }

  const openQuiz = async () => {
    try {
      const { data } = await api.get(`/paths/quiz/${lectureId}`)
      setQuiz(data)
      setShowQuiz(true)
      setQuizPrompt(false)
    } catch (err) {
      showError(err, 'Could not open the quiz.')
    }
  }

  const submitQuiz = async () => {
    if (Object.keys(answers).length < quiz.questions.length)
      return showError(null, 'Please answer all questions before submitting.')
    setSubmitting(true)
    try {
      const { data } = await api.post(`/paths/quiz/${quiz.quiz_id}/submit`, { answers })
      setResult(data)
    } catch (err) {
      showError(err, 'Could not submit the quiz.')
    }
    finally { setSubmitting(false) }
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex h-full">

      {/* ── Left: lecture list sidebar ── */}
      <aside className="hidden md:flex w-56 shrink-0 border-r border-border flex-col overflow-hidden"
        style={{ background: 'rgba(0,0,0,0.25)' }}>

        {/* Header */}
        <div className="p-4 border-b border-border shrink-0" style={{ background: '#151515' }}>
          <button onClick={() => onBack && onBack()}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-white transition mb-3">
            ← All Languages
          </button>
          {lecture && (
            <div className="flex items-center gap-2">
              <img src={iconUrl(lecture.language_icon)} alt="" className="w-6 h-6" />
              <span className="text-sm font-semibold text-white">{lecture.language_name}</span>
            </div>
          )}
        </div>

        {/* Lecture links */}
        <nav className="overflow-y-auto flex-1 py-1">
          {siblings.map((lec, i) => {
            const isActive = lec.id === lectureId
            return (
              <button key={lec.id}
                onClick={() => onNavigateLecture && onNavigateLecture(lec.id, langId)}
                className="w-full text-left px-4 py-2.5 text-xs leading-snug flex items-start gap-2 transition-all"
                style={{
                  borderLeft: isActive ? '2px solid #d13a97' : '2px solid transparent',
                  background:  isActive ? 'rgba(209,58,151,0.10)' : 'transparent',
                  color:       isActive ? '#fff' : lec.completed ? '#00c896' : '#bbb',
                }}>
                <span className="shrink-0 w-4 font-mono text-[10px] mt-0.5 opacity-60">
                  {lec.completed ? '✓' : i + 1}
                </span>
                <span className={isActive ? 'font-medium' : ''}>{lec.title}</span>
              </button>
            )
          })}
        </nav>
      </aside>

      {/* ── Right: lecture content ── */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        ) : !lecture ? (
          <ErrorState message={loadError || 'Lecture not found'} onRetry={fetchLecture} />
        ) : (
          <div className="max-w-3xl p-4 md:p-10">

            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-muted mb-5 flex-wrap">
              <button onClick={() => onBack && onBack()} className="hover:text-white transition">
                Learn
              </button>
              <span>/</span>
              <button onClick={() => onBack && onBack(lecture.language_id)} className="hover:text-white transition">{lecture.language_name}</button>
              <span>/</span>
              <span className="text-white">{lecture.title}</span>
            </div>

            {/* Title + badges + actions */}
            <div className="mb-7">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className="text-xs px-2 py-0.5 rounded-full capitalize"
                  style={{ background:'rgba(255,45,120,0.1)', border:'1px solid rgba(255,45,120,0.3)', color:'#ff2d78' }}>
                  {lecture.difficulty_level}
                </span>
                {Boolean(lecture.completed) && (
                  <span className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background:'rgba(0,200,150,0.1)', border:'1px solid rgba(0,200,150,0.3)', color:'#00c896' }}>
                    ✓ Read
                  </span>
                )}
              </div>
              <h1 className="font-serif text-2xl font-bold text-white mb-4">{lecture.title}</h1>
              <div className="flex gap-2 flex-wrap">
                {!lecture.completed && (
                  <button onClick={markComplete} disabled={completing}
                    className="btn-primary px-5 py-2 text-sm disabled:opacity-50">
                    {completing ? 'Saving…' : '✓ Mark as read'}
                  </button>
                )}
                <button onClick={toggleBookmark} aria-pressed={Boolean(lecture.bookmarked)} className="btn-ghost px-4 py-2 text-sm">
                  {lecture.bookmarked ? '★ Bookmarked' : '☆ Bookmark'}
                </button>
                <button onClick={() => askMizu()} className="btn-ghost px-4 py-2 text-sm">💧 Ask Mizu</button>
                <button onClick={() => onExplain(lectureId)} className="btn-ghost px-4 py-2 text-sm">⚡ Explain it back</button>
                {lecture.youtube_link && (
                  <a href={lecture.youtube_link} target="_blank" rel="noreferrer"
                    className="px-5 py-2 rounded-lg text-sm font-medium border border-border text-muted hover:text-white hover:border-red-500/40 transition-all flex items-center gap-2">
                    ▶ Watch Video
                  </a>
                )}
              </div>
            </div>

            {/* Lecture body */}
            <div className="glass-card p-7 mb-6">
              <div className="leading-relaxed text-[14px]"><Markdown>{lecture.content || '## Content coming soon\n\nThis lecture is being prepared.'}</Markdown></div>
            </div>

            {/* YouTube recommendation (after content) */}
            {lecture.youtube_link && (
              <div className="glass-card p-5 mb-6 flex items-center gap-4"
                style={{ borderColor: 'rgba(255,50,50,0.25)' }}>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-xl"
                  style={{ background:'rgba(255,0,0,0.1)', border:'1px solid rgba(255,0,0,0.25)' }}>
                  ▶
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white mb-0.5">
                    Recommended video for this lecture
                  </p>
                  <p className="text-xs text-muted">
                    Watch on YouTube to reinforce what you just read
                  </p>
                </div>
                <a href={lecture.youtube_link} target="_blank" rel="noreferrer"
                  className="btn-ghost px-4 py-2 text-sm shrink-0">
                  Watch →
                </a>
              </div>
            )}

            {/* Quiz prompt banner */}
            {quizPrompt && !showQuiz && !result && (
              <div className="glass-card p-5 mb-6 flex items-center gap-4 animate-fadeup"
                style={{ borderColor: 'rgba(255,176,32,0.3)' }}>
                <span className="text-3xl">📝</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white mb-0.5">
                    Ready to test your knowledge?
                  </p>
                  <p className="text-xs text-muted leading-relaxed">
                    Take a short quiz on this lecture — optional, no pressure.
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => setQuizPrompt(false)}
                    className="px-3 py-1.5 rounded-lg text-xs border border-border text-muted hover:text-white transition">
                    Skip
                  </button>
                  <button onClick={openQuiz} className="btn-primary px-4 py-1.5 text-xs">
                    Take Quiz
                  </button>
                </div>
              </div>
            )}

            {/* Quiz panel */}
            {showQuiz && quiz && (
              <div className="glass-card p-6 mb-6 animate-fadeup">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-serif text-lg font-semibold">Quiz — {lecture.title}</h2>
                  <button
                    onClick={() => { setShowQuiz(false); setResult(null); setAnswers({}); }}
                    className="text-xs text-muted hover:text-white transition">
                    ✕ Close
                  </button>
                </div>

                {result ? (
                  /* Result screen */
                  <div className="text-center py-4">
                    <div className="text-6xl font-bold mb-2" style={{
                      background: 'linear-gradient(135deg,#d13a97,#8b2fc9)',
                      WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
                    }}>
                      {result.score}%
                    </div>
                    <p className="text-muted text-sm mb-1">{result.correct} / {result.total} correct</p>
                    <p className="text-sm font-medium mt-2"
                      style={{ color: result.score >= 70 ? '#00c896' : '#ffb020' }}>
                      {result.score >= 90 ? '🔥 Outstanding! You nailed it.' :
                       result.score >= 70 ? '✅ Solid work. Keep going.' :
                       result.score >= 40 ? '📖 Getting there — review and retry.' :
                       "💡 Revisit this lecture, then try again."}
                    </p>
                    <div className="mt-5 space-y-1.5 text-left">
                      {result.results.map((r, i) => (
                        <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span style={{ color: r.isRight ? '#00c896' : '#ff4d4f', fontWeight: 600 }}>
                            {r.isRight ? '✓' : '✗'}
                          </span>
                          <span className="text-muted">Q{i+1}:</span>
                          <span style={{ color: r.isRight ? '#00c896' : '#ff4d4f' }}>
                            You answered: {optionText(quiz, r.id, r.given)}
                          </span>
                          {!r.isRight && <span className="text-muted">Correct: {optionText(quiz, r.id, r.correct)}</span>}
                        </div>
                      ))}
                    </div>
                    <button onClick={() => { setResult(null); setAnswers({}) }}
                      className="btn-ghost px-6 py-2 text-sm mt-5">
                      Retry Quiz
                    </button>
                  </div>
                ) : (
                  /* Questions */
                  <div className="space-y-6">
                    {quiz.questions.map((q, i) => (
                      <div key={q.id}>
                        <p className="text-sm font-medium text-white mb-3">{i+1}. {q.question_text}</p>
                        <div className="space-y-2">
                          {['A','B','C','D'].map(opt => {
                            const text = q[`option_${opt.toLowerCase()}`]
                            const sel  = answers[q.id] === opt
                            return (
                              <label key={opt}
                                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all focus-within:ring-2 focus-within:ring-accent ${
                                  sel ? 'border-accent/60 bg-accent/10 text-white'
                                      : 'border-border text-muted hover:border-accent/30 hover:text-white'
                                }`}>
                                <input type="radio" name={`q_${q.id}`} className="sr-only peer"
                                  onChange={() => setAnswers(a => ({ ...a, [q.id]: opt }))} />
                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                                  sel ? 'bg-accent text-white' : 'bg-white/5 text-muted'
                                }`}>{opt}</span>
                                <span className="text-sm">{text}</span>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                    <button onClick={submitQuiz} disabled={submitting}
                      className="btn-primary px-8 py-2.5 text-sm w-full disabled:opacity-50">
                      {submitting ? 'Checking…' : 'Submit Answers'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <Exercises lectureId={lectureId} onAskMizu={askMizu} />

            {/* Prev / Next navigation */}
            <div className="flex gap-3">
              {prev && (
                <button
                  className="flex-1 glass-card p-4 text-left hover:border-accent/30 transition-all group"
                  onClick={() => onNavigateLecture && onNavigateLecture(prev.id, langId)}>
                  <p className="text-[10px] text-muted mb-1 uppercase tracking-wider">← Previous</p>
                  <p className="text-sm font-medium text-white group-hover:text-accent transition-colors">
                    {prev.title}
                  </p>
                </button>
              )}
              {next && (
                <button
                  className="flex-1 glass-card p-4 text-right hover:border-accent/30 transition-all group ml-auto"
                  onClick={() => onNavigateLecture && onNavigateLecture(next.id, langId)}>
                  <p className="text-[10px] text-muted mb-1 uppercase tracking-wider">Next →</p>
                  <p className="text-sm font-medium text-white group-hover:text-accent transition-colors">
                    {next.title}
                  </p>
                </button>
              )}
            </div>

          </div>
        )}
      </div>
      {tutorOpen && lecture && (
        <TutorPanel lecture={lecture} exercise={exercise} onClearExercise={() => setExercise(null)}
          onClose={() => { setTutorOpen(false); setExercise(null) }} />
      )}
    </div>
  )
}
