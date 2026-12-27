import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import api from '../api/axios'
import History from '../components/History'
import Markdown from '../components/Markdown'
import { errorMessage } from '../lib/errors'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

test('markdown never renders raw HTML', () => {
  const { container } = render(<Markdown>{'**bold** <img src=x onerror=alert(1)>'}</Markdown>)
  expect(container.querySelector('strong')).not.toBeNull()
  expect(container.querySelector('img')).toBeNull()
})

test('error messages are readable', () => {
  expect(errorMessage({ response: { data: { error: 'Note not found' } } })).toBe('Note not found')
  expect(errorMessage({ request: {} })).toMatch(/reach the server/)
})

test('history shows a failure and can retry', async () => {
  const get = vi.spyOn(api, 'get').mockRejectedValueOnce({ request: {} }).mockResolvedValue({ data: { history: [] } })
  render(<History />)
  fireEvent.click(await screen.findByText('Try again'))
  await screen.findByText('No evaluations yet')
  expect(get).toHaveBeenCalledTimes(2)
})
