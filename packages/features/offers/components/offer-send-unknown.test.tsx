// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { useOfferActions } from '../api/hooks'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const send = vi.hoisted(() => vi.fn())

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  meSendOfferMessage: send,
}))

const toastFor = async (failure: ApiError) => {
  send.mockRejectedValue(failure)
  const show = vi.fn()
  let actions: ReturnType<typeof useOfferActions>
  const Probe = () => {
    actions = useOfferActions({ id: 'o1' } as Parameters<typeof useOfferActions>[0], 'sent', '/offers', show)
    return null
  }
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><Probe /></MemoryRouter></QueryClientProvider>))
  await act(async () => void actions.send.mutateAsync('안녕하세요').catch(() => undefined))
  await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 0)))
  act(() => root.unmount())
  return show.mock.calls[0]?.[0]
}

describe('an offer message whose answer does not arrive', () => {
  it('says it could not check, and to look at the conversation', async () => {
    expect(await toastFor(new ApiError('network', 'NETWORK_ERROR', 0))).toBe('연결이 끊겨서 메시지가 갔는지 확인하지 못했어요. 대화를 확인하고 다시 보내 주세요.')
  })

  it('keeps the plain failure for an answer from the server', async () => {
    expect(await toastFor(new ApiError('boom', 'INTERNAL', 500))).not.toContain('연결이 끊겨서')
  })
})
