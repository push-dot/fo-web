// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import InviteDialog from './invite-dialog'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const invite = vi.hoisted(() => vi.fn(() => Promise.resolve({})))

vi.mock('../api/fetchers', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/fetchers')>()), companiesInvite: invite }))

describe('an invitation address without a complete domain', () => {
  it.each(['검사', 'a@b', 'a@b.', 'a@b.c'])('is refused at the field and not sent: %s', async (address) => {
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    const company = { name: '테스트', plan: 'ULTRA', seats: { used: 1, limit: 5 } } as Parameters<typeof InviteDialog>[0]['company']
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <InviteDialog company={company} refresh={() => Promise.resolve()} onClose={() => undefined} onSent={() => undefined} />
        </QueryClientProvider>,
      ),
    )
    const input = document.querySelector<HTMLInputElement>('input[type=email]')
    if (!input) throw new Error('no field')
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, address)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => input.form?.requestSubmit())

    expect(document.querySelector('.field.err [role=alert]')?.textContent).toBe('메일 주소를 끝까지 입력해 주세요.')
    expect(invite).not.toHaveBeenCalled()
    act(() => root.unmount())
    document.body.innerHTML = ''
  })
})
