// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import OfferInbox from './offer-inbox'
import { sessionStore } from '../../../shared/auth/session'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const list = vi.hoisted(() => ({ current: {} as Record<string, unknown>, refetch: vi.fn() }))

vi.mock('../api/hooks', () => ({
  useOffers: () => ({ ...list.current, refetch: list.refetch }),
  useArchivedOffers: () => ({ ...list.current, refetch: list.refetch }),
  useOffer: () => ({}),
  useOfferMessages: () => ({}),
}))

const roots: Root[] = []

const open = async (query: Record<string, unknown>) => {
  list.current = query
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  await act(async () => root.render(<MemoryRouter><OfferInbox /></MemoryRouter>))
  return container
}

const tabs = (page: HTMLElement) => [...page.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

describe('OfferInbox before and without an answer', () => {
  it('shows a skeleton and no number while the lists load', async () => {
    const page = await open({ isError: false })
    expect(page.querySelector('.skeleton')).not.toBeNull()
    expect(tabs(page)).toEqual(['받은 제안', '보낸 제안'])
  })

  it('shows the error with retry and no number when the lists fail', async () => {
    const page = await open({ isError: true })
    expect(page.querySelector('[role="alert"]')).not.toBeNull()
    expect(tabs(page)).toEqual(['받은 제안', '보낸 제안'])
    await act(async () => page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click())
    expect(list.refetch).toHaveBeenCalled()
  })

  it('keeps the empty state when there really is nothing', async () => {
    const page = await open({ isError: false, data: { data: [], page: { total: 0 } } })
    expect(page.querySelector('.inbox-empty')).not.toBeNull()
    expect(tabs(page)).toEqual(['받은 제안 0', '보낸 제안 0'])
  })
})

describe('the empty inbox of a company account', () => {
  it('does not ask for a hub profile, which a company cannot have', async () => {
    sessionStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u', displayName: '김관리', locale: 'ko', accountType: 'EMPLOYER', companyId: 'c', companyRole: 'ADMIN' } })
    const page = await open({ isError: false, data: { data: [], page: { total: 0 } } })

    expect(page.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe('보낸 제안 0')
    await act(async () => page.querySelector<HTMLButtonElement>('[role="tab"]')?.click())
    expect(page.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe('받은 제안 0')
    expect(page.textContent).toContain('아직 받은 제안이 없어요')
    expect(page.textContent).not.toContain('허브 프로필')
    sessionStore.clear()
  })
})
