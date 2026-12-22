// @vitest-environment happy-dom
import type { Company, CompanyBillingStatus } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BUY_TERMS,
  BuyDialog,
  CHANGE_TERMS,
  CHANGE_TITLE,
  DOWNGRADE_SEATS,
  PLAN_CANCEL,
  REFUND_TERMS,
  SUBSCRIBE_CONFIRM,
  SUBSCRIBE_TITLE,
  SubscribeDialog,
} from '../../features/billing'
import PlansPage from './plans-page'
import { PLAN_TERMS } from './constants'

const billingApi = vi.hoisted(() => ({ subscribeToPlan: vi.fn() }))

vi.mock('../../features/billing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/billing')>()),
  subscribeToPlan: billingApi.subscribeToPlan,
}))

const billing = (plan: CompanyBillingStatus['plan'] = 'PRO'): CompanyBillingStatus => ({
  plan,
  audience: 'EMPLOYER',
  balanceMicroCredits: 5_160_000,
  subscriptionStatus: 'active',
  periodEndsAt: '2026-11-01T00:00:00.000Z',
  reservedMicroCredits: 0,
  monthlyMicroCredits: 15_000_000,
  spentMicroCredits: 0,
  paymentsEnabled: true,
})

const company: Company = {
  id: 'co-1',
  bNo: '2148703921',
  name: '모아페이',
  plan: 'PRO',
  verifiedAt: '2026-09-01T00:00:00.000Z',
  role: 'ADMIN',
  seats: { used: 1, limit: 2 },
}

const click = async (element: Element | undefined) => {
  if (!element) throw new Error('button not found')
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

const button = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('button')].find((item) => item.textContent?.includes(label))

describe('plan payment dialogs', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(async () => {
    vi.stubEnv('VITE_TOSS_CLIENT_KEY', 'test_ck_placeholder')
    billingApi.subscribeToPlan.mockResolvedValue(undefined)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    client.setQueryData(['billing', 'company'], billing())
    client.setQueryData(['company', 'me'], company)
    client.setQueryData(['company', 'members'], [])
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={['/employer/plans']}>
            <PlansPage />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it('opens the confirm dialog from a plan card and calls subscribeToPlan only after confirm', async () => {
    await click(button(container, 'Ultra로 올리기'))
    expect(container.textContent).toContain(CHANGE_TITLE)
    expect(billingApi.subscribeToPlan).not.toHaveBeenCalled()
    await click(button(container, SUBSCRIBE_CONFIRM))
    expect(billingApi.subscribeToPlan).toHaveBeenCalledTimes(1)
    expect(billingApi.subscribeToPlan).toHaveBeenCalledWith('ULTRA')
  })

  it('shows change terms when changing and downgrade seats when lowering the plan', async () => {
    await click(button(container, 'Ultra로 올리기'))
    for (const term of CHANGE_TERMS) expect(container.textContent).toContain(term)
    expect(container.textContent).not.toContain(DOWNGRADE_SEATS)
    await click(button(container, PLAN_CANCEL))
    await click(button(container, 'Basic으로 바꾸기'))
    expect(container.textContent).toContain(DOWNGRADE_SEATS)
  })

  it('shows the refund terms in both the credit and subscription dialogs', async () => {
    const buy = renderToStaticMarkup(
      <BuyDialog packPrice={14_000} pending={false} error={null} onSubmit={() => undefined} onClose={() => undefined} />,
    )
    const subscribe = renderToStaticMarkup(
      <SubscribeDialog
        name="Ultra"
        price="월 280,000원"
        change={false}
        downgrade={false}
        terms={PLAN_TERMS}
        pending={false}
        error={null}
        onConfirm={() => undefined}
        onClose={() => undefined}
      />,
    )
    for (const term of REFUND_TERMS) {
      expect(buy).toContain(term)
      expect(subscribe).toContain(term)
    }
    expect(buy).toContain(BUY_TERMS[0])
    expect(subscribe).toContain(SUBSCRIBE_TITLE)
  })
})