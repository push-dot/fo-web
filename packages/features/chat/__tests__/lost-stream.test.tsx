// @vitest-environment happy-dom
import { ApiError, type Message, type StreamEvent } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { SurfaceHost } from '@web/ui/a2ui'
import { runTurn } from '../utils/chat-turn'
import { CHAT_LINK_LOST } from '../constants'
import { useChatSession } from '../hooks'

vi.mock('../utils/chat-turn', async (original) => ({
  ...(await original<typeof import('../utils/chat-turn')>()),
  runTurn: vi.fn(),
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('the connection is lost in the middle of an answer', () => {
  it('keeps the question and says so until the thread can be read again', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    await client.prefetchQuery({ queryKey: ['employer-messages', 'c1'], queryFn: () => Promise.reject(new Error('offline')) })
    vi.mocked(runTurn).mockImplementation(async (_deps, _id, _body, onEvent) => {
      onEvent({ type: 'token', text: '반', seq: 1 } as StreamEvent)
      throw new ApiError('lost', 'NETWORK_ERROR', 0)
    })
    let session!: ReturnType<typeof useChatSession>
    let arrive!: (messages: Message[]) => void
    const Probe = () => {
      const [messages, setMessages] = useState<Message[]>([])
      arrive = setMessages
      session = useChatSession({
        id: 'c1',
        people: [],
        accessMode: 'FULL' as never,
        messages,
        running: undefined,
        composer: { setText: () => undefined, setFile: () => undefined, setApplicationId: () => undefined },
        copy: { busy: '', approvalNeeded: '', pollNotice: '', streamError: () => '', stopFailed: () => '' },
        surfaces: { patch: () => undefined } as unknown as SurfaceHost,
      })
      return null
    }
    await act(async () =>
      createRoot(document.createElement('div')).render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <Probe />
          </MemoryRouter>
        </QueryClientProvider>,
      ),
    )
    await act(async () => session.send({ text: '질문', intent: 'general', applicationId: '', file: null }))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))

    expect(session.alert).toBe(CHAT_LINK_LOST)
    expect(session.shell?.text).toBe('질문')

    await act(async () => arrive([{ id: 'm1', role: 'USER', text: '질문' } as Message]))

    expect(session.alert).toBeNull()
    expect(session.shell).toBeNull()
  })
})
