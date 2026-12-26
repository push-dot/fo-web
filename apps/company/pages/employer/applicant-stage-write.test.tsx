// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ApplicantPage from './applicant-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const server = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn() }))

vi.mock('../../../../packages/features/applications/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/applications/api/fetchers')>()),
  postingsApplicant: server.read,
  postingsApplicants: vi.fn(async () => ({ data: [] })),
  postingsSetApplicantStage: server.write,
}))

const detail = (stage: string) => ({
  application: { id: 'a1', revision: 1, jobId: 'p1', company: '모아페이', title: '백엔드', stage, appliedAt: '2026-10-20T01:00:00.000Z', createdAt: '2026-10-20T01:00:00.000Z' },
  documents: [],
  applicant: null,
})

const gone = () => new ApiError('network', 'NETWORK_ERROR', 0)

const roots: Root[] = []

const flush = async () => {
  for (let turn = 0; turn < 5; turn += 1) await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 0)))
}

const open = async () => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={['/employer/postings/p1/applicants/a1']}>
          <Routes>
            <Route path="/employer/postings/:id/applicants/:applicationId" element={<ApplicantPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  )
  await flush()
  return container
}

const passDocuments = async (container: HTMLElement) => {
  const radio = [...container.querySelectorAll<HTMLButtonElement>('[role=radio]')].find((button) => button.textContent === '서류 통과')!
  await act(async () => radio.click())
  await flush()
}

const alertText = (container: HTMLElement) => container.querySelector('.stage-fail')?.textContent ?? ''

beforeEach(() => {
  vi.resetAllMocks()
  server.read.mockResolvedValue(detail('APPLIED'))
})
afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

describe('a stage change whose answer does not arrive', () => {
  it('counts as done when the server already holds the stage', async () => {
    const container = await open()
    server.write.mockRejectedValue(gone())
    server.read.mockResolvedValue(detail('SCREENING'))
    await passDocuments(container)
    expect(alertText(container)).toBe('')
    expect(document.body.textContent).toContain('서류 통과 단계로 옮겼어요')
  })

  it('counts a conflict as done when the stage asked for is the one there', async () => {
    const container = await open()
    server.write.mockRejectedValue(new ApiError('resource was modified', 'REVISION_CONFLICT', 409))
    server.read.mockResolvedValue(detail('SCREENING'))
    await passDocuments(container)
    expect(document.body.textContent).toContain('서류 통과 단계로 옮겼어요')
  })

  it('says it could not check, and keeps the applicant on screen, when nothing can be read', async () => {
    const container = await open()
    server.write.mockRejectedValue(gone())
    server.read.mockRejectedValue(gone())
    await passDocuments(container)
    expect(alertText(container)).toContain('연결이 끊겨서 바뀌었는지 확인하지 못했어요. 다시 눌러 주세요.')
    expect(alertText(container)).not.toContain('바꾸지 못했어요')
    expect(container.textContent).not.toContain('지원 내용을 불러오지 못했어요')
  })
})
