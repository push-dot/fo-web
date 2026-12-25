// @vitest-environment happy-dom
import type { ApplicantDetail, ApplicantSummary } from '@push/api-client'
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ApplicantPage from './applicant-page'
import ApplicantsPage from './applicants-page'
import { STAGE_CONFLICT, STAGE_POSTING_CLOSED, STAGE_RETRY } from './constants'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const api = vi.hoisted(() => ({
  setStage: vi.fn(),
  applicants: vi.fn(),
  applicant: vi.fn(),
  counts: vi.fn(),
}))

vi.mock('../../../../src/features/applications/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../src/features/applications/api/fetchers')>()),
  postingsSetApplicantStage: api.setStage,
  postingsApplicants: api.applicants,
  postingsApplicant: api.applicant,
  postingsApplicantCounts: api.counts,
}))

const row: ApplicantSummary = {
  applicationId: 'app-2',
  applicant: { displayName: '김태윤', headline: null, jobCategory: 'dev', tenureYears: 5 },
  stage: 'SCREENING',
  revision: 4,
  appliedAt: '2026-10-20T01:00:00.000Z',
  isNew: false,
}

const detail: ApplicantDetail = {
  application: {
    id: 'app-2',
    revision: 7,
    jobId: 'job-1',
    company: '모아페이',
    title: '결제 승인 백엔드 엔지니어',
    stage: 'SCREENING',
    appliedAt: '2026-10-20T01:00:00.000Z',
    createdAt: '2026-10-20T01:00:00.000Z',
  },
  documents: [],
  applicant: {
    displayName: '김태윤',
    email: 'taeyoon.kim@gmail.com',
    headline: '백엔드 엔지니어',
    careers: [],
    skills: [],
    hubProfileId: null,
    profileSource: 'CURRENT',
    capturedAt: null,
  },
}

const conflict = () => new ApiError('resource was modified', 'REVISION_CONFLICT', 409, { currentRevision: 8 })

const closed = () => new ApiError('posting is closed', 'INVALID_TRANSITION', 409, { reason: 'POSTING_CLOSED' })

const retryButton = () => [...document.querySelectorAll('button')].find((button) => button.textContent === STAGE_RETRY)

const click = async (element: Element | null | undefined) => {
  if (!element) throw new Error('element not found')
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

const menuItem = (label: string) =>
  [...document.querySelectorAll('[role="menuitemradio"]')].find((item) => item.textContent?.includes(label))

describe('stage change sends the revision and recovers from a conflict', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const mount = (path: string, route: string, page: ReactNode) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } })
    client.setQueryData(['employer-applicants', 'job-1', null], { data: [row] })
    client.setQueryData(['employer-applicant-counts', 'job-1'], { total: 1 })
    client.setQueryData(['employer-applicant', 'job-1', 'app-2'], detail)
    client.setQueryData(['employer-posting', 'job-1'], null)
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root?.render(
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path={route} element={page} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
  }

  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    api.setStage.mockRejectedValue(conflict())
    api.applicants.mockResolvedValue({ data: [row] })
    api.applicant.mockResolvedValue(detail)
    api.counts.mockResolvedValue({ total: 1 })
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
  })

  it('on the applicant page', async () => {
    mount('/employer/postings/job-1/applicants/app-2', '/employer/postings/:id/applicants/:applicationId', <ApplicantPage />)
    await click(document.querySelector('.bottom-bar [aria-haspopup="menu"]'))
    await click(menuItem('면접'))
    expect(api.setStage).toHaveBeenCalledWith('job-1', 'app-2', 'INTERVIEW', 7)
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(STAGE_CONFLICT)
    expect(api.applicant).toHaveBeenCalled()
    expect(api.applicants).toHaveBeenCalled()
  })

  it('on the applicant list', async () => {
    mount('/employer/postings/job-1/applicants', '/employer/postings/:id/applicants', <ApplicantsPage />)
    await click(document.querySelector('.stage-pick [aria-haspopup="menu"]'))
    await click(menuItem('면접'))
    expect(api.setStage).toHaveBeenCalledWith('job-1', 'app-2', 'INTERVIEW', 4)
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(STAGE_CONFLICT)
    expect(api.applicants).toHaveBeenCalled()
    expect(api.counts).toHaveBeenCalled()
  })

  it('shows the closed-posting reason without a retry on the applicant page', async () => {
    api.setStage.mockRejectedValue(closed())
    mount('/employer/postings/job-1/applicants/app-2', '/employer/postings/:id/applicants/:applicationId', <ApplicantPage />)
    await click(document.querySelector('.bottom-bar [aria-haspopup="menu"]'))
    await click(menuItem('면접'))
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(STAGE_POSTING_CLOSED)
    expect(retryButton()).toBeUndefined()
  })

  it('shows the closed-posting reason without a retry on the applicant list', async () => {
    api.setStage.mockRejectedValue(closed())
    mount('/employer/postings/job-1/applicants', '/employer/postings/:id/applicants', <ApplicantsPage />)
    await click(document.querySelector('.stage-pick [aria-haspopup="menu"]'))
    await click(menuItem('면접'))
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(STAGE_POSTING_CLOSED)
    expect(retryButton()).toBeUndefined()
  })
})
