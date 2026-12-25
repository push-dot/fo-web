// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import JobsPage from './jobs-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('../../features/postings/api/hooks', () => ({
  usePostingPages: (key: string[]) =>
    key[1]?.includes('sort=')
      ? { isLoading: true }
      : { isLoading: false, data: { pages: [{ data: [{ id: 'a' }], page: { total: 1 } }] } },
  usePostingCount: () => ({}),
  usePostingLocations: () => ({}),
}))

vi.mock('../../features/postings/components/posting-card', () => ({ default: () => null }))

describe('sorting jobs', () => {
  it('keeps the focus on the sort button while the new order loads', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    await act(async () => root.render(<MemoryRouter><JobsPage /></MemoryRouter>))
    const button = host.querySelector<HTMLButtonElement>('.jobs-sort-btn')!
    await act(async () => {
      button.focus()
      button.click()
    })
    await act(async () => host.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')[1]!.click())
    expect(document.activeElement).toBe(button)
    expect(button.textContent).toBe('마감 임박순')
    act(() => root.unmount())
    host.remove()
  })
})
