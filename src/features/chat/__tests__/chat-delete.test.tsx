// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError } from '@push/api-client'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ChatDelete from '../components/chat-delete'
import { CHAT_DELETE_BODY, CHAT_DELETE_FAILED, CHAT_DELETE_FORBIDDEN, CHAT_DELETE_LABEL, CHAT_DELETE_TITLE } from '../constants'

const mocks = vi.hoisted(() => ({ remove: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  conversationsDelete: mocks.remove,
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (item) => item.textContent === label || item.getAttribute('aria-label') === label,
  )

const click = async (element: HTMLElement | null | undefined) => {
  await act(async () => {
    element?.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe('chat delete', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const render = async ({ admin = true, running = false, onDeleted = vi.fn(), client = new QueryClient() } = {}) => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <QueryClientProvider client={client}>
          <ChatDelete admin={admin} conversationId="c1" running={running} onDeleted={onDeleted} />
        </QueryClientProvider>,
      )
    })
    return onDeleted
  }

  beforeEach(() => {
    mocks.remove.mockReset()
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('shows the button only to an admin', async () => {
    await render({ admin: false })
    expect(button(CHAT_DELETE_LABEL)).toBeUndefined()
  })

  it('shows the button to an admin and disables it while an answer runs', async () => {
    await render({ running: true })
    expect(button(CHAT_DELETE_LABEL)?.disabled).toBe(true)
  })

  it('does nothing when the confirmation is cancelled', async () => {
    const onDeleted = await render()
    await click(button(CHAT_DELETE_LABEL))
    expect(document.body.textContent).toContain(CHAT_DELETE_TITLE)
    expect(document.body.textContent).toContain(CHAT_DELETE_BODY)

    await click(button('취소'))

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(mocks.remove).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('deletes on confirm and reports it', async () => {
    mocks.remove.mockResolvedValue(undefined)
    const onDeleted = await render()
    await click(button(CHAT_DELETE_LABEL))
    await click(button('지우기'))

    expect(mocks.remove).toHaveBeenCalledWith('c1')
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('removes the conversation from the cached list on success', async () => {
    const client = new QueryClient()
    client.setQueryData(['employer-conversations'], {
      data: [{ id: 'c1' }, { id: 'c2' }],
      page: { nextCursor: null, hasMore: false, total: 2 },
    })
    mocks.remove.mockResolvedValue(undefined)
    await render({ client })
    await click(button(CHAT_DELETE_LABEL))
    await click(button('지우기'))

    const cached = client.getQueryData<{ data: { id: string }[] }>(['employer-conversations'])
    expect(cached?.data.map((item) => item.id)).toEqual(['c2'])
  })

  it('treats a missing conversation as deleted', async () => {
    mocks.remove.mockRejectedValue(new ApiError('missing', 'NOT_FOUND', 404))
    const onDeleted = await render()
    await click(button(CHAT_DELETE_LABEL))
    await click(button('지우기'))

    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('shows the admin-only message on 403 and keeps the conversation', async () => {
    mocks.remove.mockRejectedValue(new ApiError('forbidden', 'FORBIDDEN', 403))
    const onDeleted = await render()
    await click(button(CHAT_DELETE_LABEL))
    await click(button('지우기'))

    expect(document.body.textContent).toContain(CHAT_DELETE_FORBIDDEN)
    expect(onDeleted).not.toHaveBeenCalled()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it('shows the failure message on other errors', async () => {
    mocks.remove.mockRejectedValue(new Error('offline'))
    const onDeleted = await render()
    await click(button(CHAT_DELETE_LABEL))
    await click(button('지우기'))

    expect(document.body.textContent).toContain(CHAT_DELETE_FAILED)
    expect(onDeleted).not.toHaveBeenCalled()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })
})