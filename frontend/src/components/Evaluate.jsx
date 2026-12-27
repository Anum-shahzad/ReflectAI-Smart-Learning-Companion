import { errorMessage } from '../lib/errors'
import { useState, useRef, useEffect } from 'react'
import api from '../api/axios'
import { mizuReact } from '../hooks/useMizu'
import EvaluationResult from './EvaluationResult'
import LecturePicker from './LecturePicker'

const STEPS = ['Enter topic', 'Write explanation', 'Get AI feedback']

export default function Evaluate({ initialLectureId = null }) {
  const [mode,         setMode]         = useState('lecture') // 'lecture' | 'free'
  const [lectureId,    setLectureId]    = useState(initialLectureId)
  const [topic,        setTopic]        = useState('')
  const [explanation,  setExplanation]  = useState('')
  const [step,         setStep]         = useState(0)
  const [loading,      setLoading]      = useState(false)
  const [loadingMsg,   setLoadingMsg]   = useState('')
  const [result,       setResult]       = useState(null)
  const [error,        setError]        = useState('')
  const [isRecording,  setIsRecording]  = useState(false)
  const [micError,     setMicError]     = useState('')

  const resultsRef     = useRef(null)
  const recognitionRef = useRef(null)
  const isRecordingRef = useRef(false)   // ref so onend closure can read current value
  const finalTextRef   = useRef('')      // accumulates final transcript segments

  const loadingSteps = [
    'Analyzing conceptual accuracy...',
    'Evaluating clarity of explanation...',
    'Measuring depth of understanding...',
    'Identifying knowledge gaps...',
    'Detecting misconceptions...',
    'Generating academic feedback...',
  ]

  // ── Voice recording ────────────────────────────────────────────────────────

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

  const startRecording = () => {
    setMicError('')
    if (!SpeechRecognition) {
      setMicError('Your browser does not support voice input. Try Chrome or Edge.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous     = true
    recognition.interimResults = true
    recognition.lang           = 'en-US'

    recognition.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          finalTextRef.current += e.results[i][0].transcript + ' '
        } else {
          interim += e.results[i][0].transcript
        }
      }
      setExplanation(finalTextRef.current + interim)
    }

    // Auto-restart so pauses never cut the session short
    recognition.onend = () => {
      if (isRecordingRef.current) {
        try { recognition.start() } catch (_) {}
      }
    }

    recognition.onerror = (e) => {
      if (e.error === 'no-speech') return  // normal pause — ignore
      setMicError('Microphone error: ' + e.error)
      stopRecording()
    }

    recognitionRef.current  = recognition
    isRecordingRef.current  = true
    try {
      recognition.start()
      setIsRecording(true)
    } catch {
      setMicError('Could not start microphone. Please allow microphone access.')
    }
  }

  const stopRecording = () => {
    isRecordingRef.current = false
    if (recognitionRef.current) {
      recognitionRef.current.onend = null   // prevent auto-restart
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsRecording(false)
  }

  const toggleMic = () => {
    if (isRecording) {
      stopRecording()
    } else {
      finalTextRef.current = explanation   // keep any typed text
      startRecording()
    }
  }

  // ── Submit ─────────────────────────────────────────────────────────────────

  const submit = async () => {
    if (isRecording) stopRecording()

    if (mode === 'lecture' && !lectureId) { setError('Choose a course and a lecture');            return }
    if (mode === 'free' && !topic.trim()) { setError('Please enter a topic');                    return }
    if (explanation.trim().length < 30)   { setError('Write at least a couple of sentences');    return }
    setError('')
    setLoading(true)
    setStep(2)

    let si = 0
    setLoadingMsg(loadingSteps[0])
    const interval = setInterval(() => {
      si = (si + 1) % loadingSteps.length
      setLoadingMsg(loadingSteps[si])
    }, 900)

    try {
      const { data } = await api.post('/evaluate',
        mode === 'lecture' ? { lecture_id: lectureId, explanation } : { topic, explanation })
      setResult(data)
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
      const avg = Math.round(((data.accuracy || 0) + (data.clarity || 0) + (data.depth || 0)) / 3)
      mizuReact('eval_result', {
        topic: topic || 'a lecture',
        accuracy: data.accuracy || 0,
        clarity:  data.clarity  || 0,
        depth:    data.depth    || 0,
        avg,
        misconceptions: data.misconceptions || [],
        strengths:      data.strengths      || [],
      })
    } catch (err) {
      setError(errorMessage(err, 'Evaluation failed. Please try again.'))
      setStep(1)
    } finally {
      clearInterval(interval)
      setLoading(false)
    }
  }

  const reset = () => {
    stopRecording()
    finalTextRef.current = ''
    setTopic(''); setExplanation(''); setStep(0); setLectureId(null); setResult(null); setError(''); setMicError('')
  }

  useEffect(() => () => stopRecording(), [])

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold mb-1">Evaluate a Concept</h1>
      <p className="text-muted text-sm mb-8">Explain it in your own words and see what you have covered</p>

      {/* Input card */}
      <div className="glass-card p-4 md:p-7 mb-6" data-mizu-perch="evaluate-main">

        {/* Step indicator */}
        <div className="flex gap-0 mb-7">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center
                               text-xs font-bold flex-shrink-0 transition-all duration-300
                               ${i < step  ? 'bg-teal border-teal text-black'
                               : i === step ? 'border-accent text-white shadow-[0_0_14px_rgba(209,58,151,0.4)]'
                                             : 'border-border text-muted2'}`}
                   style={i === step ? { background: 'linear-gradient(135deg,#d13a97,#8b2fc9)' } : {}}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`hidden sm:inline text-sm font-medium ${i === step ? 'text-white' : 'text-muted2'}`}>{s}</span>
              {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border mx-2" />}
            </div>
          ))}
        </div>

        <div className="flex gap-2 mb-4" role="group" aria-label="What to evaluate">
          {[['lecture', 'A course lecture'], ['free', 'Any other topic']].map(([id, label]) => (
            <button key={id} aria-pressed={mode === id} onClick={() => { setMode(id); setResult(null); setError(''); setStep(0) }}
              className={`text-sm px-3 py-1.5 rounded-lg border ${mode === id ? 'border-accent bg-accent/10 text-white' : 'border-border text-muted'}`}>
              {label}
            </button>
          ))}
        </div>

        {mode === 'lecture'
          ? <LecturePicker lectureId={lectureId} onChange={(id, title) => { setLectureId(id); setTopic(title || ''); setResult(null) }} />
          : (
        <div className="relative mb-4">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted2">🔍</span>
          <input id="mizuTopicInput"
                 value={topic}
                 onChange={e => { setTopic(e.target.value); setStep(e.target.value ? 1 : 0) }}
                 aria-label="Topic" maxLength={200}
                 placeholder="e.g. Photosynthesis, Newton's Second Law, Binary Search..."
                 className="form-input pl-10" />
        </div>

          )}

        {/* Explanation textarea */}
        <div className="relative mb-1">
          <textarea
            id="mizuExplainInput"
            aria-label="Your explanation" maxLength={5000}
            value={explanation}
            onChange={e => {
              setExplanation(e.target.value)
              if (!isRecording) finalTextRef.current = e.target.value
            }}
            placeholder={isRecording
              ? 'Listening… speak freely, take pauses — recording continues until you click Evaluate ↓'
              : 'Explain the concept in your own words. Type here or click "Use Mic" below. The AI evaluates conceptual depth, not memorised definitions...'}
            rows={6}
            className="form-input resize-y leading-relaxed"
            style={isRecording
              ? { borderColor: 'rgba(209,58,151,0.6)', boxShadow: '0 0 0 3px rgba(209,58,151,0.12)', transition: 'all .2s' }
              : {}}
          />
        </div>

        {/* Recording status */}
        <div className="flex items-center gap-2 mb-4 min-h-[22px]">
          {isRecording && (
            <>
              <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#d13a97] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#d13a97]" />
              </span>
              <span className="text-xs font-medium" style={{ color: '#d13a97' }}>
                Recording… pauses won't stop it — click <strong>Evaluate</strong> when done
              </span>
            </>
          )}
          {micError && <span className="text-xs text-red-400">{micError}</span>}
        </div>

        {error && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-danger/10 border border-danger/25 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Bottom bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted2 font-mono">{explanation.length} characters</span>

            {/* Mic button */}
            <button
              onClick={toggleMic}
              title={isRecording ? 'Stop recording' : 'Start voice — won\'t stop on pauses'}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                         transition-all duration-200 border select-none"
              style={isRecording
                ? { background: 'rgba(209,58,151,0.15)', borderColor: 'rgba(209,58,151,0.55)', color: '#d13a97' }
                : { background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.12)', color: '#aaa' }}
            >
              {isRecording ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor">
                    <rect x="2" y="2" width="10" height="10" rx="2" />
                  </svg>
                  Stop Mic
                </>
              ) : (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="2" width="6" height="12" rx="3" />
                    <path d="M5 10a7 7 0 0 0 14 0" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                    <line x1="8"  y1="22" x2="16" y2="22" />
                  </svg>
                  Use Mic
                </>
              )}
            </button>
          </div>

          <button onClick={submit} disabled={loading}
                  className="btn-primary px-8 py-2.5 text-sm disabled:opacity-60">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {loadingMsg}
              </span>
            ) : 'Evaluate →'}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
            <div ref={resultsRef} data-mizu-perch="evaluate-results">
            <div className="flex items-center gap-2 mb-5">
            <div className="w-1.5 h-1.5 rounded-full bg-teal" style={{ boxShadow: '0 0 8px #00c896' }} />
            <span className="text-xs text-muted uppercase tracking-widest font-semibold">Evaluation complete</span>
          </div>

          <EvaluationResult result={result} />

          <button onClick={reset} className="btn-primary px-6 py-2.5 text-sm">
            ← New Evaluation
          </button>
        </div>
      )}
    </div>
  )
}
