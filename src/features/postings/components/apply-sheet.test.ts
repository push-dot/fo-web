// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError } from '@push/api-client'
import { APPLY_CONSENT } from '@push/shared'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ApplySheet from './apply-sheet'
import { APPLY_COMPANY_MISSING, APPLY_CONSENT_ERROR, APPLY_LOCK, applyConfirmLabel, applyPair, defaultPicked, fileBadge, profileSub, pushDocSub, seoulWhen, togglePick, uploadSub } from '../utils/apply-copy'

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

const consentBox = () => document.querySelector<HTMLInputElement>('.apply-consent input[type="checkbox"]')
const confirmButton = () => document.querySelector<HTMLButtonElement>('.apply-actions .btn.pri')
const consentText = () => document.querySelector('.apply-consent')?.textContent ?? ''

const click = async (element: HTMLElement | null | undefined) => {
  await act(async () => {
    element?.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe('apply sheet', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const unmountSheet = () => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  }

  const renderSheet = async (company: string | null = '모아페이') => {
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
            company,
            title: '백엔드',
            onClose: () => undefined,
            onApplied: () => undefined,
          }),
        ),
      )
    })
  }

  beforeEach(() => {
    mocks.apply.mockReset().mockResolvedValue({})
  })

  afterEach(() => {
    unmountSheet()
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

  it('shows the profile as information and the consent rows on screen', async () => {
    await renderSheet()

    const profileRow = [...document.querySelectorAll<HTMLElement>('.apply-item')].find((row) =>
      row.textContent?.includes('내 프로필'),
    )
    expect(profileRow?.tagName).toBe('DIV')
    expect(profileRow?.getAttribute('role')).toBeNull()
    expect(profileRow?.hasAttribute('tabindex')).toBe(false)

    const checkboxes = [...document.querySelectorAll<HTMLElement>('[role="checkbox"]')]
    expect(checkboxes.some((row) => row.textContent?.includes('내 프로필'))).toBe(false)
    expect(checkboxes.some((row) => row.textContent?.includes('이력서'))).toBe(true)

    expect(consentBox()?.checked).toBe(false)
    expect(document.querySelectorAll('.apply-consent dt')).toHaveLength(4)
    expect(consentText()).toContain('모아페이')
    expect(consentText()).toContain(APPLY_CONSENT.receiver)
    for (const row of APPLY_CONSENT.rows) {
      expect(consentText()).toContain(row.name)
      expect(consentText()).toContain(row.value)
    }
    expect(consentText()).toContain(APPLY_CONSENT.refusal)
    expect(document.querySelector('.apply-lock')?.textContent).toBe(APPLY_LOCK)
    expect(confirmButton()?.disabled).toBe(true)
  })

  it('enables apply after consent and sends the consent with the application', async () => {
    await renderSheet()

    await click(consentBox())
    expect(consentBox()?.checked).toBe(true)
    expect(confirmButton()?.disabled).toBe(false)

    const documentRow = [...document.querySelectorAll<HTMLElement>('[role="checkbox"]')].find((row) =>
      row.textContent?.includes('이력서'),
    )
    await click(documentRow)
    expect(confirmButton()?.textContent).toBe('프로필로 지원하기')

    await click(confirmButton())
    expect(mocks.apply).toHaveBeenCalledWith('p1', [], [], { agreed: true, version: APPLY_CONSENT.version })
  })

  it('sends once even when the choices are touched while sending', async () => {
    mocks.apply.mockReturnValue(new Promise(() => undefined))
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())

    await click(consentBox())
    await click(document.querySelector<HTMLElement>('.apply-item[role="checkbox"]'))
    expect(consentBox()?.checked).toBe(true)
    expect(confirmButton()?.disabled).toBe(true)

    await click(confirmButton())
    expect(mocks.apply).toHaveBeenCalledTimes(1)
  })

  it('starts unchecked again after the sheet closes and reopens', async () => {
    await renderSheet()
    await click(consentBox())
    expect(consentBox()?.checked).toBe(true)

    unmountSheet()
    await renderSheet()
    expect(consentBox()?.checked).toBe(false)
  })

  it('unchecks and explains when consent is required again', async () => {
    mocks.apply.mockRejectedValueOnce(new ApiError('consent required', 'APPLY_CONSENT_REQUIRED', 403, { version: '1.0' }))
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())

    expect(consentBox()?.checked).toBe(false)
    expect(consentText()).toContain(APPLY_CONSENT_ERROR)
    expect(document.querySelector('.apply-error')).toBeNull()
  })

  it('unchecks and explains when the consent version is rejected', async () => {
    mocks.apply.mockRejectedValueOnce(
      new ApiError('invalid consent', 'VALIDATION_ERROR', 400, { field: 'companyConsent.version' }),
    )
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())

    expect(consentBox()?.checked).toBe(false)
    expect(consentText()).toContain(APPLY_CONSENT_ERROR)
    expect(document.querySelector('.apply-error')).toBeNull()
  })

  it('keeps apply disabled and explains when the company name is missing', async () => {
    await renderSheet(null)

    expect(consentText()).toContain(APPLY_COMPANY_MISSING)
    expect(consentBox()).toBeNull()
    expect(confirmButton()?.disabled).toBe(true)
  })
})