// @vitest-environment happy-dom
import type { Session } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import PhoneConsent from './phone-consent'

const api = vi.hoisted(() => ({ update: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  meUpdateTerms: api.update,
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const session = {
  accessToken: 'at',
  refreshToken: 'rt',
  user: { id: 'u1', accountType: 'PERSONAL' },
} as unknown as Session

const html = () => renderToStaticMarkup(<PhoneConsent session={session} onDone={() => undefined} />)

const viewHref = (markup: string, label: string) => {
  const row = markup.split('class="auth-term"').find((part) => part.includes(label))
  return row?.match(/class="auth-term-view" href="([^"]+)" target="_blank"/)?.[1]
}

describe('sign-up consent screen', () => {
  it('shows no placeholder copy', () => {
    expect(html()).not.toContain('[자리 표시]')
  })

  it('opens the document each row agrees to, in a new tab so the choices stay', () => {
    const markup = html()
    expect(viewHref(markup, '서비스 이용약관')).toBe('/terms')
    expect(viewHref(markup, '개인정보 수집·이용')).toBe('/privacy-consent')
    expect(viewHref(markup, '혜택·이벤트 알림 받기')).toBe('/marketing-consent')
    expect(viewHref(markup, '만 14세 이상이에요')).toBeUndefined()
  })

  it('sends the current legal version with the consent', async () => {
    api.update.mockReset().mockResolvedValue(undefined)
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<PhoneConsent session={session} onDone={() => undefined} />)
    })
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
  })
})
