// @vitest-environment happy-dom
import type { Session } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import PhoneConsent from './phone-consent'

const api = vi.hoisted(() => ({ update: vi.fn() }))
const legal = vi.hoisted(() => ({ status: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  meUpdateTerms: api.update,
}))

vi.mock('../../../../packages/core/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/core/api/operations')>()),
  legalStatus: legal.status,
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const session = {
  accessToken: 'at',
  refreshToken: 'rt',
  user: { id: 'u1', accountType: 'PERSONAL' },
} as unknown as Session

const client = () => new QueryClient()

const html = () =>
  renderToStaticMarkup(
    <QueryClientProvider client={client()}>
      <PhoneConsent session={session} onDone={() => undefined} />
    </QueryClientProvider>,
  )

const viewHref = (markup: string, label: string) => {
  const row = markup.split('class="auth-term"').find((part) => part.includes(label))
  return row?.match(/class="auth-term-view" href="([^"]+)" target="_blank"/)?.[1]
}

const mount = async () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(
      <QueryClientProvider client={client()}>
        <PhoneConsent session={session} onDone={() => undefined} />
      </QueryClientProvider>,
    )
  })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return { container, root }
}

describe('sign-up consent screen', () => {
  it('shows no placeholder copy', () => {
    expect(html()).not.toContain('[자리 표시]')
  })

  it('opens the versioned document each row agrees to, in a new tab so the choices stay', () => {
    const markup = html()
    expect(viewHref(markup, '서비스 이용약관')).toBe(`/terms/${LEGAL_VERSION}`)
    expect(viewHref(markup, '개인정보 수집·이용')).toBe(`/privacy-consent/${LEGAL_VERSION}`)
    expect(viewHref(markup, '혜택·이벤트 알림 받기')).toBe(`/marketing-consent/${LEGAL_VERSION}`)
    expect(viewHref(markup, '만 14세 이상이에요')).toBeUndefined()
  })

  it('links to the built version and sends it with the consent when /legal fails', async () => {
    legal.status.mockRejectedValue(new Error('down'))
    api.update.mockReset().mockResolvedValue(undefined)
    const { container, root } = await mount()
    const hrefs = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))
    expect(hrefs).toContain(`/terms/${LEGAL_VERSION}`)
    expect(hrefs).toContain(`/privacy/${LEGAL_VERSION}`)

    await act(async () => {
      container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click()
    })
    await act(async () => {
      container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(api.update).toHaveBeenCalledWith(
      { age14: true, serviceTerms: true, privacy: true, marketing: true, termsVersion: LEGAL_VERSION },
      session.accessToken,
    )
    act(() => root.unmount())
    container.remove()
    legal.status.mockReset()
  })

  it('links to 1.4 and sends 1.4 once the server publishes it', async () => {
    legal.status.mockResolvedValue({ version: '1.4', effectiveOn: '2027-02-20' })
    api.update.mockReset().mockResolvedValue(undefined)
    const { container, root } = await mount()
    const hrefs = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))
    expect(hrefs).toEqual(expect.arrayContaining(['/terms/1.4', '/privacy-consent/1.4', '/marketing-consent/1.4', '/privacy/1.4']))
    await act(async () => {
      container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click()
    })
    await act(async () => {
      container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ termsVersion: '1.4' }), session.accessToken)
    act(() => root.unmount())
    container.remove()
    legal.status.mockReset()
  })
})
