import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import api from '../api/axios'
import { Exercise } from '../components/Exercises'
import EvaluationResult from '../components/EvaluationResult'
import { compare } from '../lib/runTests'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

test('a wrong answer shows the hint and offers the solution', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { score: 0, correct: false, counted: true, hint: 'Look again' } })
  render(<Exercise number={1} exercise={{ id: 7, type: 'mcq', prompt: 'Pick', options: ['a', 'b'], score: null }} />)
  expect(screen.getByText('Check answer').disabled).toBe(true)
  fireEvent.click(screen.getByLabelText('b'))
  fireEvent.click(screen.getByText('Check answer'))
  await screen.findByText('Hint: Look again')
  expect(screen.getByText('Show solution')).toBeTruthy()
  expect(post).toHaveBeenCalledWith('/learning/exercises/7/attempt', { choice: 1 })
})

test('code results are compared with the expected values', () => {
  const [ok, bad] = compare([{ call: 'f(1)', expect: 'x' }, { call: 'f(2)', expect: null }], [{ value: '"x"' }, { error: 'TypeError' }])
  expect([ok.passed, bad.passed, bad.got]).toEqual([true, false, 'TypeError'])
})

test('ungrounded feedback says it does not count', () => {
  render(<EvaluationResult result={{ accuracy: 1, clarity: 2, depth: 3, grounded: false }} />)
  expect(screen.getByText(/does not count toward mastery/)).toBeTruthy()
})
