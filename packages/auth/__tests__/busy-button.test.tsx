// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import PhoneFlow from '../components/phone-flow'

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  authPhoneSend: () => new Promise(() => {}),
}))

describe('a slow form', () => {
  it('marks its button as busy while the server has not answered', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    act(() => root.render(<PhoneFlow onProvider={() => {}} onDone={() => {}} />))
    const button = () => host.querySelector('button[type="submit"]')!
    expect(button().getAttribute('aria-busy')).toBe('false')
    await act(async () => {
      const input = host.querySelector('input')!
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '01012345678')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => host.querySelector('form')!.requestSubmit())
    expect(button().getAttribute('aria-busy')).toBe('true')
    act(() => root.unmount())
  })
})
