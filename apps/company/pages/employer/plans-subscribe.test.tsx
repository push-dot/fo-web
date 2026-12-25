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
  CARD_AGAIN,
  CARD_FIRST,
  CHANGE_TERMS,
  CHANGE_TITLE,
  DOWNGRADE_SEATS,
  PLAN_CANCEL,
  REFUND_TERMS,
  SUBSCRIBE_TITLE,
  SubscribeDialog,
  payAmount,
} from '@web/features/billing'
import PlansPage from './plans-page'
import { CHECKOUT_TERMS } from './constants'

const billingApi = vi.hoisted(() => ({ subscribeToPlan: vi.fn() }))

vi.mock('../../../../packages/features/billing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/billing')>()),
  subscribeToPlan: billingApi.subscribeToPlan,
}))

const billing = (
  plan: CompanyBillingStatus['plan'] = 'PRO',
  extra: Partial<CompanyBillingStatus> = {},
): CompanyBillingStatus => ({
  plan,
  audience: 'EMPLOYER',
  balanceMicroCredits: 5_160_000,
  subscriptionStatus: 'active',
  periodEndsAt: '2026-11-01T00:00:00.000Z',
  reservedMicroCredits: 0,
  monthlyMicroCredits: 15_000_000,
  spentMicroCredits: 0,
  paymentsEnabled: true,
  ...extra,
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

const dialogText = (container: HTMLElement) =>
  container.querySelector('[role="dialog"]')?.textContent ?? ''

describe('plan payment dialogs', () => {
  let container: HTMLDivElement
  let root: Root
  let client: QueryClient

  beforeEach(async () => {
    vi.stubEnv('VITE_TOSS_CLIENT_KEY', 'test_ck_placeholder')
    billingApi.subscribeToPlan.mockResolvedValue(undefined)
    client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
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
    const confirm = payAmount('280,000원')
    expect(button(container, confirm)).toBeDefined()
    expect(billingApi.subscribeToPlan).not.toHaveBeenCalled()
    await click(button(container, confirm))
    expect(billingApi.subscribeToPlan).toHaveBeenCalledTimes(1)
    expect(billingApi.subscribeToPlan).toHaveBeenCalledWith('ULTRA')
  })

  it('uses the returning-card wording for a Toss subscriber', async () => {
    await act(async () => {
      client.setQueryData(['billing', 'company'], billing('PRO', { provider: 'toss' }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    await click(button(container, 'Ultra로 올리기'))
    expect(dialogText(container)).toContain(CARD_AGAIN)
    expect(dialogText(container)).not.toContain(CARD_FIRST)
  })

  it('uses the first-card wording when there is no plan', async () => {
    await act(async () => {
      client.setQueryData(['billing', 'company'], billing(null))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    await click(button(container, '구독하기'))
    expect(dialogText(container)).toContain(CARD_FIRST)
    expect(dialogText(container)).not.toContain(CARD_AGAIN)
  })

  it('mentions automatic payment once in the start and change dialogs', async () => {
    await click(button(container, 'Ultra로 올리기'))
    expect(dialogText(container).split('자동 결제돼요')).toHaveLength(2)
    await click(button(container, PLAN_CANCEL))
    await act(async () => {
      client.setQueryData(['billing', 'company'], billing(null))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    await click(button(container, '구독하기'))
    expect(dialogText(container).split('자동 결제돼요')).toHaveLength(2)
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
        amount="280,000원"
        date="2026년 12월 23일"
        change={false}
        downgrade={false}
        cardRegistered={false}
        terms={CHECKOUT_TERMS}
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