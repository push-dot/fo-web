import type { ApplicantDetail } from '@push/api-client'
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import ApplicantPage from './applicant-page'
import { PROFILE_NOW, submittedAsIs } from '@web/features/applications'
import { APPLICANT_FAILED, DOCS_NONE } from './constants'

const detail = (
  source: 'CURRENT' | 'SUBMITTED',
  stage: ApplicantDetail['application']['stage'] = 'SCREENING',
): ApplicantDetail => ({
  application: {
    id: 'app-2',
    revision: 1,
    jobId: 'job-1',
    company: '모아페이',
    title: '결제 승인 백엔드 엔지니어',
    stage,
    appliedAt: '2026-10-20T01:00:00.000Z',
    createdAt: '2026-10-20T01:00:00.000Z',
  },
  documents: [{ id: 'd1', title: '이력서', content: '소개' }],
  applicant: {
    displayName: '김태윤',
    email: 'taeyoon.kim@gmail.com',
    headline: '백엔드 엔지니어',
    careers: [],
    skills: [],
    hubProfileId: null,
    profileSource: source,
    capturedAt: source === 'SUBMITTED' ? '2026-10-20T01:00:00.000Z' : null,
  },
})

const html = (
  source: 'CURRENT' | 'SUBMITTED',
  stage?: ApplicantDetail['application']['stage'],
  change: (made: ApplicantDetail) => ApplicantDetail = (made) => made,
) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['employer-applicant', 'job-1', 'app-2'], change(detail(source, stage)))
  client.setQueryData(['employer-applicants', 'job-1', null], { data: [] })
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/employer/postings/job-1/applicants/app-2']}>
        <Routes>
          <Route
            path="/employer/postings/:id/applicants/:applicationId"
            element={<ApplicantPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('applicant detail profile line', () => {
  it('says the profile is current when there is no snapshot, and keeps the submitted line otherwise', () => {
    expect(html('CURRENT')).toContain(PROFILE_NOW)
    expect(html('CURRENT')).not.toContain('제출한 그대로')
    expect(html('SUBMITTED')).toContain(submittedAsIs('10월 20일'))
    expect(html('SUBMITTED')).not.toContain(PROFILE_NOW)
  })

  const noFile = (profile: { headline: string; careers: { company: string; role: string }[]; skills: string[] }) =>
    html('SUBMITTED', 'APPLIED', (made) => ({ ...made, documents: [], files: [], applicant: { ...made.applicant!, ...profile } as ApplicantDetail['applicant'] }))

  it('shows the profile as sent when there is no document and no file', () => {
    const markup = noFile({ headline: '서버를 만들어요', careers: [{ company: '지어낸회사', role: '개발자' }], skills: ['Kotlin'] })
    for (const sent of ['서버를 만들어요', '지어낸회사', 'Kotlin', submittedAsIs('10월 20일')]) expect(markup).toContain(sent)
    expect(markup).not.toContain(DOCS_NONE)
  })

  it('keeps saying there is no document when the sent profile is empty too', () => {
    expect(noFile({ headline: '', careers: [], skills: [] })).toContain(DOCS_NONE)
  })

  it('shows only the text 지원 취소 for a withdrawn applicant', () => {
    const markup = html('CURRENT', 'WITHDRAWN')

    expect(markup.match(/지원 취소/g)).toHaveLength(2)
    expect(markup).not.toContain('role="radiogroup"')
    expect(markup).not.toContain('role="radio"')
    expect(markup).not.toContain('aria-haspopup="menu"')
    expect(markup).not.toContain('알림이 가요')
  })
})

describe('a reload that fails', () => {
  it('keeps the applicant already read on screen', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false } } })
    const queryKey = ['employer-applicant', 'job-1', 'app-2']
    client.setQueryData(queryKey, detail('SUBMITTED'))
    await client.prefetchQuery({ queryKey, queryFn: () => Promise.reject(new ApiError('down', 'NETWORK_ERROR', 0)) })
    const markup = renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/employer/postings/job-1/applicants/app-2']}>
          <Routes>
            <Route path="/employer/postings/:id/applicants/:applicationId" element={<ApplicantPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(markup).toContain('김태윤')
    expect(markup).not.toContain(APPLICANT_FAILED)
  })
})
