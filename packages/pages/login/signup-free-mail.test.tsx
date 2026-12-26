// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import SignupPage from './signup-page'
import { FREE_MAIL_SIGNUP_COPY, SIGNUP_MAIL_FAILED_COPY } from './constants'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const signup = vi.hoisted(() => vi.fn())
const legal = vi.hoisted(() => ({ status: vi.fn() }))

vi.mock('../../auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/auth')>()),
  authEmailSignup: signup,
}))

vi.mock('../../core/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/core/api/operations')>()),
  legalStatus: legal.status,
}))

const type = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('employer sign-up with free mail', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  beforeEach(() => {
    sessionStorage.clear()
    signup.mockReset()
    legal.status.mockReset().mockRejectedValue(new Error('down'))
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root?.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={['/signup?accountType=EMPLOYER']}>
            <SignupPage />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
  })

  const fill = async (email: string) => {
    const name = container?.querySelector<HTMLInputElement>('input[autocomplete="name"]')
    const mail = container?.querySelector<HTMLInputElement>('input[type="email"]')
    if (!name || !mail) throw new Error('no sign-up inputs')
    const terms = container?.querySelector<HTMLInputElement>('input[type="checkbox"]')
    await act(async () => {
      type(name, '김서준')
      type(mail, email)
      terms?.click()
    })
    await act(async () => {
      container?.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return mail
  }

  it('shows the error under the email field and sends nothing', async () => {
    const mail = await fill('hr@gmail.com')
    expect(signup).not.toHaveBeenCalled()
    expect(mail.closest('label')?.textContent).toContain(FREE_MAIL_SIGNUP_COPY)
    expect(mail.getAttribute('aria-invalid')).toBe('true')
  })

  it('shows the same error when the server rejects the domain', async () => {
    signup.mockRejectedValueOnce(new ApiError('company email required', 'FREE_MAIL_DOMAIN', 422, { field: 'email' }))
    const mail = await fill('hr@acme.kr')
    expect(signup).toHaveBeenCalledOnce()
    expect(mail.closest('label')?.textContent).toContain(FREE_MAIL_SIGNUP_COPY)
  })

  it('says the mail failed, not the login, when the server cannot send it', async () => {
    signup.mockRejectedValueOnce(new ApiError('internal error', 'INTERNAL', 500, null))
    await fill('hr@acme.kr')
    expect(container?.textContent).toContain(SIGNUP_MAIL_FAILED_COPY)
    expect(container?.textContent).not.toContain('로그인에 실패했어요')
  })

  it('does not say the mail was not sent when no answer arrived', async () => {
    signup.mockRejectedValueOnce(new ApiError('fetch failed', 'NETWORK', 0, null))
    await fill('hr@acme.kr')
    expect(container?.textContent).toContain('연결이 끊겨서 인증 코드가 갔는지 확인하지 못했어요. 메일함을 보고 다시 눌러 주세요.')
  })

  it('links to the built version and sends it with the employer sign-up while /legal fails', async () => {
    const hrefs = [...(container?.querySelectorAll('a') ?? [])].map((link) => link.getAttribute('href'))
    expect(hrefs).toContain(`/terms/${LEGAL_VERSION}`)
    expect(hrefs).toContain(`/privacy-consent/${LEGAL_VERSION}`)
    expect(hrefs).toContain(`/privacy/${LEGAL_VERSION}`)

    signup.mockResolvedValueOnce({ cooldownSeconds: 60, expiresAt: '2027-01-20T00:00:00.000Z' })
    await fill('hr@acme.kr')
    expect(signup).toHaveBeenCalledWith(expect.objectContaining({ termsVersion: LEGAL_VERSION }))
  })

  it('links to 1.4 and sends 1.4 once the server publishes it', async () => {
    act(() => root?.unmount())
    legal.status.mockResolvedValue({ version: '1.4', effectiveOn: '2027-02-20' })
    root = createRoot(container!)
    await act(async () => {
      root?.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={['/signup?accountType=EMPLOYER']}>
            <SignupPage />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const hrefs = [...(container?.querySelectorAll('a') ?? [])].map((link) => link.getAttribute('href'))
    expect(hrefs).toEqual(expect.arrayContaining(['/terms/1.4', '/privacy-consent/1.4', '/privacy/1.4']))

    signup.mockResolvedValueOnce({ cooldownSeconds: 60, expiresAt: '2027-02-20T00:00:00.000Z' })
    await fill('hr@acme.kr')
    expect(signup).toHaveBeenCalledWith(expect.objectContaining({ termsVersion: '1.4' }))
  })
})
