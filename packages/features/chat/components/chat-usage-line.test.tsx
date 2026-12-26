import type { CompanyBillingStatus } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { NO_CREDITS } from '@web/features/billing'
import ChatApp from './chat-app'

const billing = (monthly: number, spent: number, balance: number) =>
  ({ plan: null, audience: 'EMPLOYER', monthlyMicroCredits: monthly, spentMicroCredits: spent, balanceMicroCredits: balance, reservedMicroCredits: 0 }) as CompanyBillingStatus

const page = (client: QueryClient) =>
  renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ChatApp screen="new">{null}</ChatApp>
      </MemoryRouter>
    </QueryClientProvider>,
  )

const withBilling = (data?: CompanyBillingStatus) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false } } })
  if (data) client.setQueryData(['billing', 'company'], data)
  return client
}

const meters = (html: string) => html.match(/chat-(top-)?meter/g)?.length ?? 0

describe('chat usage line', () => {
  it('says there is no credit, with no percent or bar, when nothing was granted', () => {
    const html = page(withBilling(billing(0, 0, 0)))
    expect(html.split(NO_CREDITS)).toHaveLength(3)
    expect(html).not.toContain('% 썼어요')
    expect(meters(html)).toBe(0)
  })

  it('shows neither when credits bought before are left', () => {
    const html = page(withBilling(billing(0, 0, 1_000_000)))
    expect(html).not.toContain(NO_CREDITS)
    expect(html).not.toContain('% 썼어요')
    expect(meters(html)).toBe(0)
  })

  it('keeps the percent and bar for a grant, unused or used up', () => {
    const unused = page(withBilling(billing(3_000_000, 0, 3_000_000)))
    expect(unused).toContain('이번 달 0% 썼어요')
    expect(meters(unused)).toBe(2)
    expect(page(withBilling(billing(3_000_000, 3_000_000, 0)))).toContain('이번 달 100% 썼어요')
  })

  it('shows nothing of it while loading or after billing fails', async () => {
    const client = withBilling()
    const loading = page(client)
    await client.prefetchQuery({ queryKey: ['billing', 'company'], queryFn: () => Promise.reject(new Error('down')) })
    for (const html of [loading, page(client)]) {
      expect(html).not.toContain(NO_CREDITS)
      expect(html).not.toContain('% 썼어요')
      expect(meters(html)).toBe(0)
    }
  })
})
