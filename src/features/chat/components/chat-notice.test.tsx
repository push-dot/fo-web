// @vitest-environment happy-dom
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@push/api-client'

import { AI_NOTICE_CONFIRM, AI_NOTICE_FAILED, AI_NOTICE_ROWS, AI_NOTICE_TITLE, AI_NOTICE_VERSION } from '../constants'
import { closeAiNotice, useAiNoticeOpen } from '@web/core/utils/ai-notice-store'
import ChatRoom from './chat-room'

const operations = vi.hoisted(() => ({
  meConsents: vi.fn(),
  mePatchConsents: vi.fn(),
}))

vi.mock('../../../../packages/core/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/core/api/operations')>()),
  meConsents: operations.meConsents,
  mePatchConsents: operations.mePatchConsents,
}))

vi.mock('./chat-app', () => ({
  default: ({ children, dock }: { children: ReactNode; dock?: ReactNode }) => (
    <div>
      {children}
      {dock}
    </div>
  ),
}))

const applicants = vi.hoisted(() => ({ lists: [], failed: false, retry: vi.fn() }))

vi.mock('../../applications', () => ({ useApplicantsByPosting: () => applicants }))

vi.mock('../../../../packages/features/billing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/billing')>()),
  usePaymentsOpen: () => true,
}))

vi.mock('../../company', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../company')>()),
  useEmployerPlan: () => ({ plan: 'ULTRA', settled: true }),
  useMyCompany: () => ({ data: { role: 'ADMIN' } }),
}))

vi.mock('../../postings', () => ({ useMyPostings: () => ({ data: { data: [] } }) }))

const session = vi.hoisted(() => ({
  copy: null as null | { streamError: (error: unknown) => string },
}))

vi.mock('../hooks', async () => {
  const { createContext } = await import('react')
  const store = {
    subscribe: () => () => undefined,
    has: () => false,
    surfaceId: () => undefined,
  }
  return {
    ChatActionsContext: createContext(null),
    useChatUsage: () => null,
    useChatSession: (options: { copy: { streamError: (error: unknown) => string } }) => {
      session.copy = options.copy
      return {
      store,
      shell: null,
      sending: false,
      gate: 'ok',
      announce: '',
      answerFailure: null,
      alert: null,
      sent: false,
      send: vi.fn(),
        stop: vi.fn(),
      }
    },
  }
})

vi.mock('../api/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/hooks')>()),
  useAccessMode: () => ({ accessMode: 'AUTO', pick: vi.fn() }),
  useEmployerConversations: () => ({ data: { data: [] } }),
  useEmployerMessages: () => ({ data: undefined, isError: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn() }),
  useEmployerTurns: () => ({ data: undefined, isError: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn() }),
}))

const flush = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

const NoticeState = () => <span data-testid="notice-state">{useAiNoticeOpen() ? 'open' : 'closed'}</span>

describe('chat AI notice', () => {
  let container: HTMLDivElement
  let root: Root
  let client: QueryClient

  const render = async () => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <ChatRoom screen="new" />
            <NoticeState />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    await flush()
  }

  beforeEach(() => {
    closeAiNotice()
    session.copy = null
    operations.meConsents.mockResolvedValue({ referenceData: false, updatedAt: null, aiTransfer: { version: null, at: null } })
    operations.mePatchConsents.mockImplementation(async (patch: { aiTransferVersion: string }) => ({
      referenceData: false,
      updatedAt: '2026-12-23T00:00:00.000Z',
      aiTransfer: { version: patch.aiTransferVersion, at: '2026-12-23T00:00:00.000Z' },
    }))
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.clearAllMocks()
  })

  it('says why a picked file was not attached', async () => {
    operations.meConsents.mockResolvedValue({ referenceData: false, updatedAt: null, aiTransfer: { version: AI_NOTICE_VERSION, at: '2026-12-23T00:00:00.000Z' } })
    await render()
    const input = container.querySelector<HTMLInputElement>('input[type=file]')
    Object.defineProperty(input, 'files', { value: [new File([], 'a.pdf', { type: 'application/pdf' })] })
    await act(async () => {
      input?.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(container.querySelector('[role=alert]')?.textContent).toContain('내용이 없는 파일')
  })

  it('shows the notice without a composer until the transfer is confirmed', async () => {
    await render()
    expect(container.textContent).toContain(AI_NOTICE_TITLE)
    for (const row of AI_NOTICE_ROWS) expect(container.textContent).toContain(row.text)
    expect(container.querySelector('textarea')).toBeNull()
    const confirm = [...container.querySelectorAll('button')].find((item) => item.textContent === AI_NOTICE_CONFIRM)
    await act(async () => {
      confirm?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await flush()
    expect(operations.mePatchConsents).toHaveBeenCalledWith({ aiTransfer: true, aiTransferVersion: AI_NOTICE_VERSION })
    expect(container.querySelector('textarea')).not.toBeNull()
    expect(container.textContent).not.toContain(AI_NOTICE_TITLE)
  })

  it('opens the same notice when an open chat gets CONSENT_REQUIRED', async () => {
    operations.meConsents.mockResolvedValue({
      referenceData: false,
      updatedAt: null,
      aiTransfer: { version: 'web-employer-1.0', at: '2026-12-23T00:00:00.000Z', aiTransferValid: true },
    })
    await render()
    expect(session.copy).not.toBeNull()

    let text = ''
    await act(async () => {
      text = session.copy?.streamError(new ApiError('consent', 'CONSENT_REQUIRED', 403)) ?? ''
    })
    await flush()

    expect(text).toBe(AI_NOTICE_TITLE)
    expect(container.querySelector('[data-testid="notice-state"]')?.textContent).toBe('open')
  })

  it('says the applicant list did not load and tries again', async () => {
    operations.meConsents.mockResolvedValue({
      referenceData: false,
      updatedAt: null,
      aiTransfer: { version: 'web-employer-1.0', at: '2026-12-23T00:00:00.000Z', aiTransferValid: true },
    })
    applicants.failed = true
    await render()
    expect(container.textContent).toContain('지원자 목록을 불러오지 못했어요')
    await act(async () => [...container.querySelectorAll('button')].find((item) => item.textContent === '다시 시도')?.click())
    expect(applicants.retry).toHaveBeenCalled()
    applicants.failed = false
  })

  it('keeps the conversation open when a later consent refresh fails', async () => {
    await render()
    const confirm = [...container.querySelectorAll('button')].find((item) => item.textContent === AI_NOTICE_CONFIRM)
    await act(async () => {
      confirm?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await flush()
    expect(container.querySelector('textarea')).not.toBeNull()
    operations.meConsents.mockRejectedValue(new Error('offline'))
    await act(async () => {
      await client.refetchQueries({ queryKey: ['consents'] })
    })
    await flush()
    expect(container.querySelector('textarea')).not.toBeNull()
  })

  it('keeps the notice when saving the confirmation fails', async () => {
    operations.mePatchConsents.mockRejectedValue(new Error('offline'))
    await render()
    const confirm = [...container.querySelectorAll('button')].find((item) => item.textContent === AI_NOTICE_CONFIRM)
    await act(async () => {
      confirm?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await flush()
    expect(container.textContent).toContain(AI_NOTICE_FAILED)
    expect(container.textContent).toContain(AI_NOTICE_TITLE)
    expect(container.querySelector('textarea')).toBeNull()
  })
})