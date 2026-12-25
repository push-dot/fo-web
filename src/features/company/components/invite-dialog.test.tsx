// @vitest-environment happy-dom
import type { Company } from '@push/api-client'
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import InviteDialog from './invite-dialog'
import { INVITE_FAILED_SEND, INVITE_FREE_MAIL } from '../constants'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const invite = vi.hoisted(() => vi.fn())

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  companiesInvite: invite,
}))

const company: Company = {
  id: 'c1',
  bNo: '1234567890',
  name: '모아페이',
  plan: 'PRO',
  verifiedAt: '2026-11-01T00:00:00.000Z',
  role: 'ADMIN',
  seats: { used: 1, limit: 3 },
}

const type = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('invite dialog with free mail', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  beforeEach(() => {
    invite.mockReset()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    act(() => {
      root?.render(
        <QueryClientProvider client={client}>
          <InviteDialog company={company} refresh={async () => undefined} onClose={() => undefined} onSent={() => undefined} />
        </QueryClientProvider>,
      )
    })
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
  })

  const send = async (email: string) => {
    const input = document.querySelector<HTMLInputElement>('input[type="email"]')
    if (!input) throw new Error('no email input')
    await act(async () => type(input, email))
    await act(async () => {
      input.form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return input
  }

  it('shows the error under the email field and sends nothing', async () => {
    const input = await send('hr@naver.com')
    expect(invite).not.toHaveBeenCalled()
    expect(input.closest('label')?.textContent).toContain(INVITE_FREE_MAIL)
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('shows the same error when the server rejects the domain', async () => {
    invite.mockRejectedValueOnce(new ApiError('company email required', 'FREE_MAIL_DOMAIN', 422, { field: 'email' }))
    const input = await send('hr@acme.kr')
    expect(invite).toHaveBeenCalledOnce()
    expect(input.closest('label')?.textContent).toContain(INVITE_FREE_MAIL)
    expect(document.body.textContent).not.toContain(INVITE_FAILED_SEND)
  })

  it('takes the failure message away once the address is changed', async () => {
    invite.mockRejectedValueOnce(new ApiError('invite mail failed', 'PROVIDER_ERROR', 502))
    const input = await send('hr@acme.kr')
    expect(document.body.textContent).toContain(INVITE_FAILED_SEND)
    await act(async () => type(input, 'hr@acme.co.kr'))
    expect(document.body.textContent).not.toContain(INVITE_FAILED_SEND)
  })
})
