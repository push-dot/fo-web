// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import JobsPage from './jobs-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const list = vi.hoisted(() => ({ current: {} as Record<string, unknown>, more: vi.fn() }))

vi.mock('../../features/postings/api/hooks', () => ({
  usePostingPages: () => list.current,
  usePostingCount: () => ({}),
  usePostingLocations: () => ({}),
}))

vi.mock('../../features/postings/components/posting-card', () => ({ default: () => null }))

const answered = (total: number, hasNextPage: boolean) => ({
  isLoading: false,
  isSuccess: true,
  hasNextPage,
  fetchNextPage: list.more,
  data: { pages: [{ data: [{ id: 'a' }], page: { total } }] },
})

const mount = async () => {
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  await act(async () => root.render(<MemoryRouter><JobsPage /></MemoryRouter>))
  return { host, done: () => { act(() => root.unmount()); host.remove() } }
}

const openCategory = (host: HTMLElement) =>
  act(async () => [...host.querySelectorAll<HTMLButtonElement>('.jobs-facet > .chip')][0]!.click())

const applyLabel = () => document.querySelector('.jobs-pop-actions .btn.pri')?.textContent

afterEach(() => vi.unstubAllGlobals())

describe('loading further jobs', () => {
  it('asks for the next page when the loader comes near the screen', async () => {
    let seen: (entries: { isIntersecting: boolean }[]) => void = () => {}
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: typeof seen) {
        seen = callback
      }
      observe() {}
      disconnect() {}
    })
    list.current = answered(30, true)
    const page = await mount()
    expect(list.more).not.toHaveBeenCalled()
    act(() => seen([{ isIntersecting: true }]))
    expect(list.more).toHaveBeenCalledWith({ cancelRefetch: false })
    page.done()
  })
})

describe('the filter button while the new count loads', () => {
  it('shows the total already known', async () => {
    list.current = answered(8, false)
    const page = await mount()
    await openCategory(page.host)
    expect(applyLabel()).toBe('공고 8개 보기')
    page.done()
  })

  it('names no number when none is known', async () => {
    list.current = { isLoading: true }
    const page = await mount()
    await openCategory(page.host)
    expect(applyLabel()).toBe('공고 보기')
    page.done()
  })
})
