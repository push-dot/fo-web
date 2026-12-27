// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import type { SurfaceHost } from '@web/ui/a2ui'
import { conversationsAttach } from '../api/fetchers'
import { UNREADABLE_NOTICE } from '@web/core/config/masking'
import { streamErrorText } from '../constants'
import { useChatSession, type Outgoing } from '../hooks'

vi.mock('../api/fetchers', async (original) => ({
  ...(await original<typeof import('../api/fetchers')>()),
  conversationsAttach: vi.fn(),
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

it('takes a refused file out so another can be chosen, and keeps the typed words', async () => {
  const refusal = new ApiError('only pdf files are accepted', 'VALIDATION_ERROR', 400, { field: 'file' })
  vi.mocked(conversationsAttach).mockRejectedValue(refusal)
  const composer = { setText: vi.fn(), setFile: vi.fn(), setApplicationId: () => undefined }
  let send: ((out: Outgoing) => void) | undefined
  const Probe = () => {
    send = useChatSession({
      id: 'c1',
      people: [],
      accessMode: 'FULL' as never,
      messages: [],
      running: undefined,
      composer,
      copy: { busy: '', approvalNeeded: '', pollNotice: '', streamError: streamErrorText, stopFailed: () => '' },
      surfaces: { patch: () => undefined } as unknown as SurfaceHost,
    }).send
    return null
  }
  const root = createRoot(document.createElement('div'))
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <Probe />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  )
  await act(async () => send?.({ text: '검사', intent: 'chat' as never, applicationId: '', file: new File(['x'], 'text.pdf') }))
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  expect(composer.setFile).toHaveBeenCalledWith(null)
  expect(composer.setText).toHaveBeenCalledWith('검사')
  expect(streamErrorText(refusal)).toBe(UNREADABLE_NOTICE)
  act(() => root.unmount())
})
