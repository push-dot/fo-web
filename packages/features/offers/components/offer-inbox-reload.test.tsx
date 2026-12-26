import { ApiError } from '@push/api-client'
import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import OfferInbox from './offer-inbox'
import { OFFER_LOAD_ERROR } from '../constants'

const offer = {
  id: 'o1',
  sender: { id: 's1', displayName: '이담당' },
  recipient: { id: 'r1', displayName: '정지원' },
  message: '검사 제안',
  posting: null,
  status: 'ACCEPTED',
  readAt: null,
  respondedAt: null,
  canSend: true,
  createdAt: '2026-11-10T00:00:00.000Z',
  archivedAt: null,
}

const failedReload = vi.hoisted(() => ({ isError: true, error: null as unknown, refetch: vi.fn() }))

vi.mock('../api/hooks', () => ({
  useOffers: () => ({ ...failedReload, data: { data: [offer], page: { total: 1 } } }),
  useArchivedOffers: () => ({ ...failedReload, data: { data: [], page: { total: 0 } } }),
  useOffer: () => ({ ...failedReload, data: offer }),
  useOfferMessages: () => ({ data: { data: [] } }),
  useOfferActions: () => ({ blocked: [], menu: { isPending: false }, send: { isPending: false }, accept: { isPending: false }, decline: { isPending: false } }),
}))

const reload = (status: number) => {
  failedReload.error = new ApiError('x', 'X', status)
  return renderToStaticMarkup(<RouterProvider router={createMemoryRouter([{ path: '/', element: <OfferInbox selectedId="o1" /> }])} />)
}

describe('a reload of the inbox that fails', () => {
  it.each([0, 503])('keeps the conversation already read, with its message box, on %i', (status) => {
    const markup = reload(status)
    expect(markup).toContain('msg-composer')
    expect(markup).not.toContain(OFFER_LOAD_ERROR)
  })

  it.each([403, 404])('takes the conversation and the list off the screen on %i', (status) => {
    const markup = reload(status)
    expect(markup).not.toContain('msg-composer')
    expect(markup).not.toContain('이담당')
  })
})
