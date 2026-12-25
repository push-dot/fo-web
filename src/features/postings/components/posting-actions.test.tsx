// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PostingView } from '../../../shared/api/mock'
import { APPLIED_HINT, APPLIED_LABEL, APPLY_ASIDE, APPLY_LABEL, BOOKMARK_LABEL, SAMPLE_APPLY_BLOCKED, SHARE_LABEL, WITHDRAWN_APPLY_BLOCKED } from '../constants'
import PostingActions from './posting-actions'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  session: { user: { accountType: 'PERSONAL', companyId: null } } as unknown,
}))

vi.mock('../../../../packages/core/session/use-session', () => ({
  useSession: () => mocks.session,
}))

vi.mock('../api/fetchers', () => ({
  postingsBookmark: vi.fn(),
  postingsUnbookmark: vi.fn(),
}))

const posting = (extra: Partial<PostingView> = {}) =>
  ({
    id: 'p1',
    company: '모아페이',
    title: '백엔드 엔지니어',
    imageUrl: null,
    deadline: null,
    bookmarked: false,
    applied: false,
    applicantCount: 0,
    ...extra,
  }) as PostingView

describe('posting actions for a sample posting', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const render = async (item: PostingView) => {
    const client = new QueryClient()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        createElement(
          QueryClientProvider,
          { client },
          createElement(
            MemoryRouter,
            null,
            createElement(PostingActions, { posting: item, onToast: () => undefined }),
          ),
        ),
      )
    })
  }

  const applyButtons = () =>
    [...document.querySelectorAll<HTMLButtonElement>('button')].filter(
      (button) => button.textContent === APPLY_LABEL || button.textContent === APPLIED_LABEL,
    )

  beforeEach(() => {
    mocks.session = { user: { accountType: 'PERSONAL', companyId: null } }
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('disables both apply buttons and points each at the sample explanation', async () => {
    await render(posting({ isSample: true }))

    const buttons = applyButtons()
    expect(buttons).toHaveLength(2)
    for (const button of buttons) {
      expect(button.disabled).toBe(true)
      const note = document.getElementById(button.getAttribute('aria-describedby') ?? '')
      expect(note?.textContent).toBe(SAMPLE_APPLY_BLOCKED)
    }
    expect(document.querySelector('.job-hint')?.textContent).toBe(SAMPLE_APPLY_BLOCKED)
    expect(document.querySelector('.job-hint')?.textContent).not.toBe(APPLY_ASIDE)
    expect(document.querySelector('.job-bar-note')?.textContent).toBe(SAMPLE_APPLY_BLOCKED)
  })

  it('keeps the applied label for a sample posting that already has an application', async () => {
    await render(posting({ isSample: true, applied: true }))

    const buttons = applyButtons()
    expect(buttons).toHaveLength(2)
    for (const button of buttons) {
      expect(button.textContent).toBe(APPLIED_LABEL)
      expect(button.disabled).toBe(true)
    }
  })

  it('leaves bookmark and share alone and never opens the sheet for a sample', async () => {
    await render(posting({ isSample: true }))

    const bookmark = document.querySelector<HTMLButtonElement>(`button[aria-label="${BOOKMARK_LABEL}"]`)
    const share = document.querySelector<HTMLButtonElement>(`button[aria-label="${SHARE_LABEL}"]`)
    expect(bookmark?.disabled).toBe(false)
    expect(share?.disabled).toBe(false)

    for (const button of applyButtons()) await act(async () => button.click())
    expect(document.querySelector('.apply-sheet')).toBeNull()
  })

  it('replaces the apply buttons with plain text after a withdrawal', async () => {
    await render(posting({ applied: true, applicationWithdrawn: true }))

    expect(applyButtons()).toHaveLength(0)
    const notes = [...document.querySelectorAll('.job-blocked')]
    expect(notes).toHaveLength(2)
    for (const note of notes) expect(note.textContent).toBe(WITHDRAWN_APPLY_BLOCKED)
    expect(document.querySelector(`button[aria-label="${BOOKMARK_LABEL}"]`)).not.toBeNull()
    expect(document.querySelector(`button[aria-label="${SHARE_LABEL}"]`)).not.toBeNull()
    expect(document.querySelector('.job-hint')).toBeNull()
    expect(document.body.textContent).not.toContain(APPLIED_HINT)
    expect(document.body.textContent).not.toContain(APPLY_ASIDE)
  })

  it('keeps the sample text first when a sample is also withdrawn', async () => {
    await render(posting({ isSample: true, applied: true, applicationWithdrawn: true }))

    const buttons = applyButtons()
    expect(buttons).toHaveLength(2)
    for (const button of buttons) expect(button.disabled).toBe(true)
    expect(document.querySelector('.job-hint')?.textContent).toBe(SAMPLE_APPLY_BLOCKED)
  })

  it('keeps the normal hint and enabled apply for a posting that is not a sample', async () => {
    await render(posting())

    const buttons = applyButtons()
    expect(buttons).toHaveLength(2)
    for (const button of buttons) {
      expect(button.disabled).toBe(false)
      expect(button.getAttribute('aria-describedby')).toBeNull()
    }
    expect(document.querySelector('.job-hint')?.textContent).toBe(APPLY_ASIDE)
    expect(document.querySelector('.job-bar-note')).toBeNull()
  })

  it('leaves the clock row out when the posting has no deadline', async () => {
    await render(posting())

    const paths = [...document.querySelectorAll('.job-meta svg path')].map((path) => path.getAttribute('d'))
    expect(paths.some((d) => d?.startsWith('M20.5 12'))).toBe(false)
  })

  it('shows the clock row when the posting has a deadline', async () => {
    await render(posting({ deadline: '2026-12-31' }))

    const paths = [...document.querySelectorAll('.job-meta svg path')].map((path) => path.getAttribute('d'))
    expect(paths.some((d) => d?.startsWith('M20.5 12'))).toBe(true)
    expect(document.querySelector('.job-meta')?.textContent).toContain('마감')
  })
})
