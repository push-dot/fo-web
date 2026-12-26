// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { useOfferActions } from '../../features/offers/api/hooks'
import OffersPage from './offers-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const calls = vi.hoisted(() => ({ offer: vi.fn(), accept: vi.fn(), send: vi.fn() }))

vi.mock('../../features/offers/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/offers/api/fetchers')>()),
  meOffer: calls.offer,
  meOffers: () => Promise.resolve({ data: [], page: {} }),
  meOfferMessages: () => Promise.resolve({ data: [] }),
  meAcceptOffer: calls.accept,
  meSendOfferMessage: calls.send,
}))

const gone = new ApiError('resource not found', 'NOT_FOUND', 404)

const mount = async (element: React.ReactNode) => {
  const host = document.createElement('div')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const root = createRoot(host)
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/offers/o1']}>
          <Routes>
            <Route path="/offers/:id" element={element} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })
  await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 0)))
  return { host, invalidate }
}

describe('an offer that can no longer be seen', () => {
  it('says so, leads back to the list and reads the list again', async () => {
    calls.offer.mockRejectedValue(gone)
    const { host, invalidate } = await mount(<OffersPage />)
    expect(host.textContent).toContain('지금은 볼 수 없는 제안이에요.')
    expect(host.textContent).toContain('제안 목록으로 가기')
    expect(host.textContent).not.toContain('다시 시도')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['offers'] })
  })

  it.each(['accept', 'send'] as const)('says the same and reads again when %s answers 404', async (kind) => {
    calls[kind].mockRejectedValue(gone)
    const show = vi.fn()
    let actions!: ReturnType<typeof useOfferActions>
    const Probe = () => {
      actions = useOfferActions({ id: 'o1' } as never, 'received', '/offers', show)
      return null
    }
    const { invalidate } = await mount(createElement(Probe))
    await act(async () => void (await (kind === 'accept' ? actions.accept.mutateAsync() : actions.send.mutateAsync('안녕하세요')).catch(() => {})))
    expect(show).toHaveBeenCalledWith('지금은 볼 수 없는 제안이에요.', expect.objectContaining({ tone: 'err' }))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['offer', 'o1'] })
  })
})
