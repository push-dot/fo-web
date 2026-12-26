// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError } from '@push/api-client'
import { APPLY_CONSENT } from '@push/shared'
import { act, createElement } from 'react'
import type { ListedSource } from '@web/core/api/sources'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ApplySheet from './apply-sheet'
import { SAMPLE_APPLY_BLOCKED, SOURCE_AI, WITHDRAWN_APPLY_BLOCKED } from '../constants'
import { FILE_NOT_CHECKED_NOTICE, ORIGINAL_REMOVED_APPLY_REASON } from '@web/core/config/documents'
import { MASKED_NOTICE } from '@web/core/config/masking'
import { APPLY_COMPANY_MISSING, APPLY_CONSENT_ERROR, APPLY_CONSENT_REQUIRED_ERROR, APPLY_LOCK, APPLY_RETRY, NO_DOCS_CTA, NO_DOCS_TITLE, ORIGINAL_BADGE, applyConfirmLabel, applyPair, defaultPicked, fileBadge, profileSub, pushDocSub, seoulWhen, sourceKindLabel, togglePick, uploadSub } from '../utils/apply-copy'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  apply: vi.fn(),
  get: vi.fn(),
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
    ] as ListedSource[],
    isPending: false,
    isSuccess: true,
    refetch: vi.fn(),
  },
  contact: { data: { phone: '+821012345678', email: 'a@b.co', loginEmail: null }, isPending: false },
}))

vi.mock('../../profile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../profile')>()),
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
  postingsGet: mocks.get,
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

  const renderSheet = async (company: string | null = '모아페이', client = new QueryClient()) => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        createElement(
          MemoryRouter,
          null,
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
        ),
      )
    })
  }

  beforeEach(() => {
    mocks.apply.mockReset().mockResolvedValue({})
    mocks.sources.refetch.mockReset().mockResolvedValue({})
  })

  afterEach(() => {
    unmountSheet()
  })

  const withoutFiles = async (profile: Partial<typeof mocks.profile.data>, check: () => Promise<void>) => {
    const held = { sources: mocks.sources.data, profile: mocks.profile.data }
    mocks.sources.data = []
    mocks.profile.data = { ...held.profile, ...profile }
    try {
      await renderSheet()
      await check()
    } finally {
      mocks.sources.data = held.sources
      mocks.profile.data = held.profile
    }
  }

  it('applies with the profile alone when there is no file, once for a double press', async () => {
    await withoutFiles({}, async () => {
      expect(document.querySelector('.apply-profile')?.classList.contains('on')).toBe(true)
      expect(document.querySelector('.apply-actions a.btn.sec')?.textContent).toBe(NO_DOCS_CTA)
      expect(confirmButton()?.textContent).toBe('프로필로 지원하기')
      await click(consentBox())
      await act(async () => {
        confirmButton()?.click()
        confirmButton()?.click()
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(mocks.apply.mock.calls).toEqual([['p1', [], [], { agreed: true, version: APPLY_CONSENT.version }]])
    })
  })

  it.each([
    ['a role only', { careers: [], skills: [] }],
    ['a career and no role', { jobCategory: '' }],
    ['an empty profile', { jobCategory: '', careers: [], skills: [] }],
  ])('keeps the no-documents sheet for %s', async (_, profile) => {
    await withoutFiles(profile, async () => {
      expect(document.body.textContent).toContain(NO_DOCS_TITLE)
      expect(document.querySelector('.apply-actions button.btn.pri')).toBeNull()
    })
  })

  it('says the documents did not load and does not send without them', async () => {
    const held = mocks.sources
    mocks.sources = { isPending: false, isSuccess: false, isError: true, refetch: held.refetch } as never
    await renderSheet()
    await click(consentBox())
    expect(document.body.textContent).toContain('내 서류를 불러오지 못했어요')
    expect(confirmButton()?.disabled).toBe(true)
    mocks.sources = held
  })

  it('shows the reason the server gives when it refuses the application', async () => {
    mocks.apply.mockRejectedValue(new ApiError('refused', 'CONFLICT', 409, null, '다른 변경과 겹쳤어요.'))
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())
    expect(document.body.textContent).toContain('다른 변경과 겹쳤어요.')
    expect(document.body.textContent).not.toContain('연결이 잠시 끊겼어요')
  })

  it('counts only documents in the confirm label', () => {
    expect(applyConfirmLabel(0)).toBe('프로필로 지원하기')
    expect(applyConfirmLabel(3)).toBe('프로필과 서류 3개로 지원하기')
    expect(applyConfirmLabel(1)).toBe('프로필과 서류 1개로 지원하기')
  })

  it('picks only the first Push document by default', () => {
    expect(defaultPicked([{ id: 'u1', origin: 'UPLOAD' }, { id: 'a1', origin: 'AI' }, { id: 'a2', origin: 'AI' }])).toEqual(['a1'])
    expect(
      defaultPicked([
        { id: 'a1', origin: 'AI', originalRemovedReason: 'RESIDENT_NUMBER' },
        { id: 'a2', origin: 'AI' },
      ]),
    ).toEqual(['a2'])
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

  it('names the document kinds the API defines and falls back to the original badge', () => {
    expect(sourceKindLabel('resume')).toBe('이력서')
    expect(sourceKindLabel('RESUME')).toBe('이력서')
    expect(sourceKindLabel('PORTFOLIO')).toBe('포트폴리오')
    expect(sourceKindLabel('cover_letter')).toBe('자기소개서')
    expect(sourceKindLabel('CAREER_STATEMENT')).toBe('경력기술서')
    expect(sourceKindLabel('HUB_PROFILE')).toBe('프로필')
    expect(sourceKindLabel('something-new')).toBe(ORIGINAL_BADGE)
    expect(sourceKindLabel(null)).toBe(ORIGINAL_BADGE)
    expect(sourceKindLabel('')).toBe(ORIGINAL_BADGE)
  })

  it('puts the tailored document badge under the name and keeps upload badges on the right', async () => {
    const original = mocks.sources.data
    mocks.sources.data = [
      ...original,
      {
        id: 'u1',
        fileName: '포트폴리오.pdf',
        mimeType: 'application/pdf',
        size: 1,
        pageCount: 2,
        createdAt: '2026-10-20T01:00:00.000Z',
        origin: 'UPLOAD',
      },
    ]
    try {
      await renderSheet()

      const rows = [...document.querySelectorAll<HTMLElement>('[role="checkbox"]')]
      const tailored = rows.find((row) => row.textContent?.includes(SOURCE_AI))
      const upload = rows.find((row) => row.textContent?.includes('포트폴리오'))
      expect(tailored?.querySelector('.apply-copy .apply-name')?.textContent).toBe('이력서')
      expect(tailored?.querySelector('.apply-copy .apply-below')?.textContent).toBe(SOURCE_AI)
      expect(tailored?.lastElementChild?.classList.contains('apply-copy')).toBe(true)
      expect(upload?.querySelector('.apply-copy .apply-below')).toBeNull()
      expect(upload?.lastElementChild?.classList.contains('badge')).toBe(true)
    } finally {
      mocks.sources.data = original
    }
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
    expect(confirmButton()?.getAttribute('aria-disabled')).toBe('true')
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

  it('keeps the sheet open and blocks sending when the server rejects a sample posting', async () => {
    mocks.apply.mockRejectedValueOnce(new ApiError('sample posting', 'SAMPLE_POSTING', 409))
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())

    expect(document.querySelector('.apply-sheet')).not.toBeNull()
    expect(document.querySelector('.apply-error')?.textContent).toBe(SAMPLE_APPLY_BLOCKED)
    expect(document.querySelector('.apply-error')?.textContent).not.toContain('다시')
    expect(confirmButton()?.disabled).toBe(true)
    expect(confirmButton()?.textContent).toBe(applyConfirmLabel(1))

    await click(consentBox())
    expect(document.querySelector('.apply-error')?.textContent).toBe(SAMPLE_APPLY_BLOCKED)
    expect(confirmButton()?.disabled).toBe(true)
  })

  it('shows the removed-original notice on a file that cannot be chosen', async () => {
    const original = mocks.sources.data
    mocks.sources.data = [
      ...original,
      {
        id: 'u1',
        fileName: '주민등록번호_이력서.txt',
        mimeType: 'text/plain',
        size: 1,
        pageCount: 1,
        createdAt: '2026-10-20T01:00:00.000Z',
        origin: 'UPLOAD',
        originalRemovedReason: 'RESIDENT_NUMBER',
      },
    ]
    try {
      await renderSheet()
      const row = [...document.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')].find((item) =>
        item.textContent?.includes('주민등록번호_이력서'),
      )

      expect(row?.disabled).toBe(true)
      expect(row?.textContent).toContain(`${MASKED_NOTICE} ${ORIGINAL_REMOVED_APPLY_REASON}`)
      expect(row?.getAttribute('aria-checked')).toBe('false')
      await click(row)
      expect(row?.getAttribute('aria-checked')).toBe('false')
    } finally {
      mocks.sources.data = original
    }
  })

  it('unpicks a file the server reports as removed and keeps the rest of the sheet', async () => {
    const original = mocks.sources.data
    mocks.sources.data = [
      ...original,
      {
        id: 'u1',
        fileName: '포트폴리오.pdf',
        mimeType: 'application/pdf',
        size: 1,
        pageCount: 1,
        createdAt: '2026-10-20T01:00:00.000Z',
        origin: 'UPLOAD',
      },
    ]
    mocks.apply.mockRejectedValueOnce(
      new ApiError('removed', 'FILE_ORIGINAL_REMOVED', 409, { sourceId: 'u1' }),
    )
    try {
      await renderSheet()
      const upload = [...document.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')].find((item) =>
        item.textContent?.includes('포트폴리오'),
      )
      await click(upload)
      await click(consentBox())
      await click(confirmButton())

      expect(mocks.apply).toHaveBeenCalledWith('p1', ['a1'], ['u1'], { agreed: true, version: APPLY_CONSENT.version })
      expect(mocks.sources.refetch).toHaveBeenCalled()
      expect(document.querySelector('.apply-sheet')).not.toBeNull()
      const row = [...document.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')].find((item) =>
        item.textContent?.includes('포트폴리오'),
      )
      expect(row?.disabled).toBe(true)
      expect(row?.textContent).toContain(`${MASKED_NOTICE} ${ORIGINAL_REMOVED_APPLY_REASON}`)
      expect(confirmButton()?.textContent).toBe(applyConfirmLabel(1))
      expect(document.querySelector('.apply-error')).toBeNull()
    } finally {
      mocks.sources.data = original
    }
  })

  it('retries FILE_NOT_CHECKED five times, then shows the notice and a retry button', async () => {
    vi.useFakeTimers()
    let inFlight = 0
    let maxInFlight = 0
    mocks.apply.mockImplementation(async () => {
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      await Promise.resolve()
      inFlight -= 1
      throw new ApiError('checking', 'FILE_NOT_CHECKED', 409, { sourceId: 'a1' })
    })
    try {
      await renderSheet()
      await act(async () => {
        consentBox()?.click()
      })
      await act(async () => {
        confirmButton()?.click()
      })
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(mocks.apply).toHaveBeenCalledTimes(1)
      expect(confirmButton()?.getAttribute('aria-busy')).toBe('true')

      for (let attempt = 0; attempt < 5; attempt += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(3000)
        })
      }
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })

      expect(mocks.apply).toHaveBeenCalledTimes(6)
      expect(maxInFlight).toBe(1)
      expect(document.querySelector('.apply-error')?.textContent).toBe(FILE_NOT_CHECKED_NOTICE)
      expect(confirmButton()?.textContent).toBe(APPLY_RETRY)
      expect(confirmButton()?.disabled).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops retrying when the sheet closes', async () => {
    vi.useFakeTimers()
    mocks.apply.mockRejectedValue(new ApiError('checking', 'FILE_NOT_CHECKED', 409, { sourceId: 'a1' }))
    try {
      await renderSheet()
      await act(async () => {
        consentBox()?.click()
      })
      await act(async () => {
        confirmButton()?.click()
      })
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(mocks.apply).toHaveBeenCalledTimes(1)

      unmountSheet()
      await vi.advanceTimersByTimeAsync(20_000)
      expect(mocks.apply).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows the withdrawal text and refreshes the posting without closing the sheet', async () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    mocks.apply.mockRejectedValueOnce(new ApiError('withdrawn', 'APPLICATION_WITHDRAWN', 409))
    await renderSheet('모아페이', client)
    await click(consentBox())
    await click(confirmButton())

    expect(document.querySelector('.apply-sheet')).not.toBeNull()
    expect(document.querySelector('.apply-error')?.textContent).toBe(WITHDRAWN_APPLY_BLOCKED)
    expect(confirmButton()?.disabled).toBe(true)
    expect(confirmButton()?.textContent).not.toContain('다시')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posting', 'p1'] })
  })

  it('says the posting closed, not that sending failed, when the apply and the posting answer 404', async () => {
    const gone = new ApiError('resource not found', 'NOT_FOUND', 404)
    mocks.apply.mockRejectedValueOnce(gone)
    mocks.get.mockReset().mockRejectedValueOnce(gone)
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())
    expect(document.body.textContent).toContain('공고가 마감돼서 지원할 수 없어요.')
    expect(document.body.textContent).not.toContain('지원을 보내지 못했어요')
    expect(confirmButton()?.disabled).toBe(true)
  })

  it('keeps the send failure when only a chosen file is missing', async () => {
    mocks.apply.mockRejectedValueOnce(new ApiError('resource not found', 'NOT_FOUND', 404))
    mocks.get.mockReset().mockResolvedValueOnce({})
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())
    expect(document.body.textContent).toContain('지원을 보내지 못했어요')
  })

  it('unchecks and explains when consent is required again', async () => {
    mocks.apply.mockRejectedValueOnce(new ApiError('consent required', 'APPLY_CONSENT_REQUIRED', 403, { version: '1.0' }))
    await renderSheet()
    await click(consentBox())
    await click(confirmButton())

    expect(consentBox()?.checked).toBe(false)
    expect(consentText()).toContain(APPLY_CONSENT_REQUIRED_ERROR)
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