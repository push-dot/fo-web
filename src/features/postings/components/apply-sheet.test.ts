// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ApplySheet from './apply-sheet'
import { APPLY_LOCK, APPLY_SENT, applyConfirmLabel, applyPair, defaultPicked, fileBadge, profileSub, pushDocSub, seoulWhen, togglePick, uploadSub } from '../utils/apply-copy'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  apply: vi.fn(),
  profile: {
    data: {
      displayName: '김서준',
      jobCategory: 'dev',
      tenureYears: 4,
      careers: [{}, {}],
      skills: ['Kotlin', 'Spring Boot', 'JPA', 'Kafka', 'Redis', 'AWS', 'Docker'],
    },
  },
  sources: {
    data: [
      {
        id: 'a1',
        fileName: '이력서.pdf',
        mimeType: 'application/pdf',
        size: 1,
        pageCount: 1,
        createdAt: '2026-10-20T01:00:00.000Z',
        origin: 'AI',
      },
    ],
    isPending: false,
    isSuccess: true,
  },
  contact: { data: { phone: '+821012345678', email: 'a@b.co', loginEmail: null }, isPending: false },
}))

vi.mock('../../profile', () => ({
  useMyProfile: () => mocks.profile,
  useSources: () => mocks.sources,
}))

vi.mock('../api/hooks', () => ({
  CONTACT_KEY: ['me', 'contact'],
  useContact: () => mocks.contact,
}))

vi.mock('../api/fetchers', () => ({
  contactPhoneSend: vi.fn(),
  meSendContactEmail: vi.fn(),
  meVerifyContactEmail: vi.fn(),
  meVerifyContactPhone: vi.fn(),
  postingsApply: mocks.apply,
}))

const now = new Date('2026-11-05T03:00:00.000Z')

describe('apply sheet', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  beforeEach(() => {
    mocks.apply.mockReset().mockResolvedValue({})
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('counts only documents in the confirm label', () => {
    expect(applyConfirmLabel(0)).toBe('프로필로 지원하기')
    expect(applyConfirmLabel(3)).toBe('프로필과 서류 3개로 지원하기')
    expect(applyConfirmLabel(1)).toBe('프로필과 서류 1개로 지원하기')
  })

  it('picks only the first Push document by default', () => {
    expect(defaultPicked([{ id: 'u1', origin: 'UPLOAD' }, { id: 'a1', origin: 'AI' }, { id: 'a2', origin: 'AI' }])).toEqual(['a1'])
    expect(defaultPicked([{ id: 'u1', origin: 'UPLOAD' }])).toEqual([])
    expect(defaultPicked([])).toEqual([])
  })

  it('toggles a row without touching the others', () => {
    expect(togglePick(['a', 'b'], 'b')).toEqual(['a'])
    expect(togglePick(['a'], 'b')).toEqual(['a', 'b'])
    expect(togglePick([], 'a')).toEqual(['a'])
  })

  it('writes the day in Seoul time, today as 오늘', () => {
    expect(seoulWhen('2026-11-05T01:00:00.000Z', now)).toBe('오늘')
    expect(seoulWhen('2026-10-02T01:00:00.000Z', now)).toBe('10월 2일')
    expect(seoulWhen('2026-11-04T16:00:00.000Z', now)).toBe('오늘')
  })

  it('builds the row sub lines and skips what the API leaves out', () => {
    const created = { createdAt: '2026-10-20T01:00:00.000Z', pageCount: null }
    expect(pushDocSub({ ...created, company: '모아페이', postingTitle: '백엔드', pageCount: null }, now)).toBe('모아페이 · 백엔드 · 10월 20일')
    expect(pushDocSub(created, now)).toBe('10월 20일')
    expect(uploadSub({ createdAt: '2026-08-03T01:00:00.000Z', pageCount: 14 }, now)).toBe('8월 3일 · 14쪽')
    expect(uploadSub({ createdAt: null, pageCount: null }, now)).toBe('')
    expect(profileSub('개발 · 4년차', 2, 7)).toBe('개발 · 4년차 · 경력 2개 · 기술 7개')
  })

  it('shows the file type and the posting pair', () => {
    expect(fileBadge('이력서.final.pdf')).toBe('PDF')
    expect(applyPair('모아페이', '백엔드')).toBe('모아페이 · 백엔드')
    expect(applyPair(null, '백엔드')).toBe('백엔드')
    expect(applyPair(undefined, undefined)).toBe('')
  })

  it('shows the profile as information and applies with only the profile', async () => {
    const client = new QueryClient()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        createElement(
          QueryClientProvider,
          { client },
          createElement(ApplySheet, {
            postingId: 'p1',
            company: '모아페이',
            title: '백엔드',
            onClose: () => undefined,
            onApplied: () => undefined,
          }),
        ),
      )
    })

    const profileRow = [...document.querySelectorAll<HTMLElement>('.apply-item')].find((row) =>
      row.textContent?.includes('내 프로필'),
    )
    expect(profileRow?.tagName).toBe('DIV')
    expect(profileRow?.getAttribute('role')).toBeNull()
    expect(profileRow?.hasAttribute('tabindex')).toBe(false)

    const checkboxes = [...document.querySelectorAll<HTMLElement>('[role="checkbox"]')]
    expect(checkboxes.some((row) => row.textContent?.includes('내 프로필'))).toBe(false)
    expect(checkboxes.some((row) => row.textContent?.includes('이력서'))).toBe(true)

    const hint = document.querySelector('.apply-hint')
    expect(hint?.textContent).toContain(APPLY_SENT)
    expect(hint?.textContent).toContain(APPLY_LOCK)

    const documentRow = checkboxes.find((row) => row.textContent?.includes('이력서'))
    await act(async () => {
      documentRow?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    const confirm = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
      (button) => button.textContent === '프로필로 지원하기',
    )
    expect(confirm?.disabled).toBe(false)
    await act(async () => {
      confirm?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(mocks.apply).toHaveBeenCalledWith('p1', [], [])
  })
})