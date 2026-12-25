// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError, type ConversationListItem } from '@push/api-client'
import { act, createElement, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ChatApp from '../components/chat-app'
import AiNotice from '../components/ai-notice'
import { CHAT_DELETE_BODY, CHAT_DELETE_FAILED, CHAT_DELETE_FORBIDDEN, CHAT_DELETE_LABEL, CHAT_DELETE_TITLE } from '../constants'

const mocks = vi.hoisted(() => ({
  remove: vi.fn(),
  navigate: vi.fn(),
  conversations: [] as ConversationListItem[],
  role: 'ADMIN' as 'ADMIN' | 'MEMBER',
}))

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  conversationsDelete: mocks.remove,
}))

vi.mock('../api/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/hooks')>()),
  useEmployerConversations: () => ({ data: { data: mocks.conversations }, isError: false }),
}))

vi.mock('../hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../hooks')>()),
  useChatUsage: () => null,
}))

vi.mock('../../company', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../company')>()),
  useMyCompany: () => ({ data: { role: mocks.role } }),
}))

vi.mock('@legendapp/list/react', async () => {
  const { createElement: h } = await import('react')
  return {
    LegendList: <T,>({ data, renderItem }: { data: T[]; renderItem: (args: { item: T; index: number }) => ReactNode }) =>
      h(
        'div',
        null,
        data.map((item, index) => h('div', { key: index }, renderItem({ item, index }))),
      ),
  }
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const conversation = (id: string, title: string, patch: Partial<ConversationListItem> = {}): ConversationListItem => ({
  id,
  revision: 1,
  applicationId: null,
  title,
  pinned: false,
  createdAt: '2026-11-10T00:00:00.000Z',
  updatedAt: '2026-11-10T00:00:00.000Z',
  status: 'DONE',
  queuePosition: null,
  lastLine: null,
  lastMessagePreview: '',
  createdBy: { displayName: '이민아' },
  postingId: null,
  ...patch,
})

const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (item) => item.textContent === label || item.getAttribute('aria-label') === label,
  )

const deleteButtons = () => [
  ...document.querySelectorAll<HTMLButtonElement>(`button[aria-label="${CHAT_DELETE_LABEL}"]`),
]

const click = async (element: HTMLElement | null | undefined) => {
  await act(async () => {
    element?.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe('chat delete', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined
  let client: QueryClient | undefined

  const render = async ({
    activeId,
    screen = 'list',
    notice = false,
    queryClient = new QueryClient(),
  }: {
    activeId?: string
    screen?: 'list' | 'new' | 'thread'
    notice?: boolean
    queryClient?: QueryClient
  } = {}) => {
    client = queryClient
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <ChatApp screen={screen} activeId={activeId}>
              {notice ? <AiNotice pending={false} failed={false} onConfirm={() => undefined} /> : <div />}
            </ChatApp>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
  }

  const rerender = async ({
    activeId,
    screen = 'list',
    notice = false,
    queryClient = client!,
  }: {
    activeId?: string
    screen?: 'list' | 'new' | 'thread'
    notice?: boolean
    queryClient?: QueryClient
  } = {}) => {
    await act(async () => {
      root?.render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <ChatApp screen={screen} activeId={activeId}>
              {notice ? <AiNotice pending={false} failed={false} onConfirm={() => undefined} /> : <div />}
            </ChatApp>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
  }

  beforeEach(() => {
    mocks.remove.mockReset()
    mocks.navigate.mockReset()
    mocks.role = 'ADMIN'
    mocks.conversations = [conversation('c1', '첫 대화'), conversation('c2', '둘째 대화')]
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
    client = undefined
  })

  it('keeps the chosen id when the list order changes while the dialog is open', async () => {
    mocks.remove.mockResolvedValue(undefined)
    await render()
    await click(deleteButtons()[0])
    expect(document.body.textContent).toContain('첫 대화')

    mocks.conversations = [mocks.conversations[1]!, mocks.conversations[0]!]
    await rerender()
    await click(button('지우기'))

    expect(mocks.remove).toHaveBeenCalledWith('c1')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('goes to the new-conversation screen when the open conversation is deleted', async () => {
    mocks.remove.mockResolvedValue(undefined)
    await render({ activeId: 'c1' })
    await click(deleteButtons()[0])
    await click(button('지우기'))

    expect(mocks.navigate).toHaveBeenCalledWith('/employer/chat/new')
  })

  it('does not navigate when another conversation is deleted', async () => {
    mocks.remove.mockResolvedValue(undefined)
    await render({ activeId: 'c1' })
    await click(deleteButtons()[1])
    await click(button('지우기'))

    expect(mocks.remove).toHaveBeenCalledWith('c2')
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('lets an admin delete while the AI notice is on screen', async () => {
    mocks.remove.mockResolvedValue(undefined)
    await render({ screen: 'thread', notice: true })
    expect(deleteButtons()).toHaveLength(2)

    await click(deleteButtons()[0])
    await click(button('지우기'))

    expect(mocks.remove).toHaveBeenCalledWith('c1')
  })

  it('lets an admin delete on the new-conversation page', async () => {
    mocks.remove.mockResolvedValue(undefined)
    await render({ screen: 'new' })
    expect(deleteButtons()).toHaveLength(2)

    await click(deleteButtons()[0])
    await click(button('지우기'))

    expect(mocks.remove).toHaveBeenCalledWith('c1')
  })

  it('shows a member no delete button on the notice or the new-conversation page', async () => {
    mocks.role = 'MEMBER'
    await render({ screen: 'thread', notice: true })
    expect(deleteButtons()).toHaveLength(0)

    await rerender({ screen: 'new' })
    expect(deleteButtons()).toHaveLength(0)
  })

  it.each([
    ['running', { status: 'RUNNING' }],
    ['queued', { queuePosition: 2 }],
  ] as const)('disables the delete button for a %s conversation', async (_label, patch) => {
    mocks.conversations = [conversation('c1', '대화', patch)]
    await render()
    expect(deleteButtons()[0]?.disabled).toBe(true)
  })

  it('enables the delete button for a conversation that waits for approval', async () => {
    mocks.conversations = [conversation('c1', '대화', { status: 'NEEDS_APPROVAL' })]
    await render()
    expect(deleteButtons()[0]?.disabled).toBe(false)
  })

  it('disables confirm when the kept conversation starts running while the dialog is open', async () => {
    await render()
    await click(deleteButtons()[0])
    expect(button('지우기')?.disabled).toBe(false)

    mocks.conversations = [conversation('c1', '첫 대화', { status: 'RUNNING' }), mocks.conversations[1]!]
    await rerender()

    expect(button('지우기')?.disabled).toBe(true)
  })

  it('does nothing when the confirmation is cancelled', async () => {
    await render()
    await click(deleteButtons()[0])
    expect(document.body.textContent).toContain(CHAT_DELETE_TITLE)
    expect(document.body.textContent).toContain(CHAT_DELETE_BODY)

    await click(button('취소'))

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(mocks.remove).not.toHaveBeenCalled()
  })

  it('treats a missing conversation as deleted', async () => {
    mocks.remove.mockRejectedValue(new ApiError('missing', 'NOT_FOUND', 404))
    await render({ activeId: 'c1' })
    await click(deleteButtons()[0])
    await click(button('지우기'))

    expect(mocks.navigate).toHaveBeenCalledWith('/employer/chat/new')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('shows the admin-only message on 403 and keeps the dialog open', async () => {
    mocks.remove.mockRejectedValue(new ApiError('forbidden', 'FORBIDDEN', 403))
    await render()
    await click(deleteButtons()[0])
    await click(button('지우기'))

    expect(document.body.textContent).toContain(CHAT_DELETE_FORBIDDEN)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it('shows the failure message on other errors', async () => {
    mocks.remove.mockRejectedValue(new Error('offline'))
    await render()
    await click(deleteButtons()[0])
    await click(button('지우기'))

    expect(document.body.textContent).toContain(CHAT_DELETE_FAILED)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })
})