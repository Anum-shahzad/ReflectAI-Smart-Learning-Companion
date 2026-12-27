import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import Select from '../components/Select'

afterEach(cleanup)

test('the dropdown works with the keyboard', () => {
  const onChange = vi.fn()
  render(<Select label="Course" value="" onChange={onChange}
    options={[{ value: '', label: 'All' }, { value: 1, label: 'Python' }, { value: 2, label: 'Redis' }]} />)
  const box = screen.getByRole('combobox', { name: 'Course' })
  fireEvent.keyDown(box, { key: 'Enter' })
  expect(screen.getAllByRole('option')).toHaveLength(3)
  fireEvent.keyDown(box, { key: 'r' })
  fireEvent.keyDown(box, { key: 'Enter' })
  expect(onChange).toHaveBeenCalledWith('2')
  expect(screen.queryByRole('listbox')).toBeNull()
})
