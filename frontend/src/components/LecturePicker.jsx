import { useEffect, useState } from 'react'
import api from '../api/axios'
import { showError } from '../lib/errors'
import Select from './Select'

// Course, then lecture, then what the answer will be checked against
export default function LecturePicker({ lectureId, onChange }) {
  const [languages, setLanguages] = useState([])
  const [language, setLanguage] = useState('')
  const [lectures, setLectures] = useState([])
  const [rubric, setRubric] = useState(null)

  useEffect(() => {
    api.get('/paths').then(r => setLanguages(r.data.languages)).catch(err => showError(err, 'Could not load the courses.'))
    if (lectureId) {
      api.get(`/paths/lecture/${lectureId}`)
        .then(r => { setLanguage(String(r.data.lecture.language_id)); onChange(lectureId, r.data.lecture.title) })
        .catch(err => showError(err, 'Could not load that lecture.'))
    }
  }, [])

  useEffect(() => {
    if (!language) return setLectures([])
    let live = true
    api.get(`/paths/${language}/lectures`).then(r => { if (live) setLectures(r.data.lectures) })
      .catch(err => showError(err, 'Could not load the lectures.'))
    return () => { live = false }
  }, [language])

  useEffect(() => {
    setRubric(null)
    if (!lectureId) return
    let live = true
    api.get(`/evaluate/rubric/${lectureId}`).then(r => { if (live) setRubric(r.data) }).catch(() => {})
    return () => { live = false }
  }, [lectureId])

  return (
    <div className="mb-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <Select label="Course" value={language} onChange={v => { setLanguage(v); onChange(null) }} className="sm:!w-48"
          options={[{ value: '', label: 'Choose a course' }, ...languages.map(l => ({ value: l.id, label: l.name }))]} />
        <Select label="Lecture" value={lectureId || ''} disabled={!language} className="sm:flex-1"
          onChange={v => { const id = Number(v) || null; onChange(id, lectures.find(l => l.id === id)?.title) }}
          options={[{ value: '', label: 'Choose a lecture' }, ...lectures.map(l => ({ value: l.id, label: l.title }))]} />
      </div>
      {rubric?.objectives.length > 0 && (
        <div className="mt-3 text-xs text-muted">
          <p className="mb-1">Your explanation will be checked for:</p>
          <ul className="list-disc pl-5 space-y-0.5">{rubric.objectives.map(o => <li key={o}>{o}</li>)}</ul>
        </div>
      )}
    </div>
  )
}
