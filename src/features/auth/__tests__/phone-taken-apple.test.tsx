// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '../api/schemas'
import PhoneFlow from '../components/phone-flow'

const api = vi.hoisted(() => ({ send: vi.fn(), verify: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  authPhoneSend: api.send,
  authPhoneVerify: api.verify,
}))

const takenNumber = async (onProvider: (provider: string) => void) => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  api.verify.mockClear()
  api.send.mockResolvedValue({ expiresInSec: 180, cooldownSeconds: 60 })
  api.verify.mockRejectedValue(new ApiError('taken', 'PHONE_TAKEN', 409, { provider: 'apple' }))
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  act(() => root.render(<PhoneFlow onProvider={onProvider} onDone={() => {}} />))
  const type = (value: string) =>
    act(async () => {
      const input = host.querySelector('input')!
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
  const submit = () => act(async () => host.querySelector('form')!.requestSubmit())
  await type('01012345678')
  await submit()
  await type('123456')
  if (!api.verify.mock.calls.length) await submit()
  return { host, root }
}

describe('a number that belongs to an Apple account', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('says where to sign in', async () => {
    const { host, root } = await takenNumber(() => {})
    expect(host.textContent).toContain('Apple로 가입한 계정이에요. 지금은 Push 앱에서 로그인해 주세요.')
    expect(host.textContent).not.toContain('Apple로 로그인')
    act(() => root.unmount())
  })

  it('signs in with Apple from the card when the switch is on', async () => {
    vi.stubEnv('VITE_APPLE_SIGN_IN_LIVE', '1')
    const chosen = vi.fn()
    const { host, root } = await takenNumber(chosen)
    expect(host.textContent).not.toContain('Push 앱에서 로그인해 주세요')
    const button = [...host.querySelectorAll('button')].find((item) => item.textContent?.includes('Apple로 로그인'))!
    await act(async () => button.click())
    expect(chosen).toHaveBeenCalledWith('apple')
    act(() => root.unmount())
  })
})

describe('a code that cannot be sent', () => {
  it('says that the code was not sent and keeps the number', async () => {
    api.send.mockRejectedValue(new ApiError('offline', 'NETWORK_ERROR', 0))
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    act(() => root.render(<PhoneFlow onProvider={() => {}} onDone={() => {}} />))
    await act(async () => {
      const input = host.querySelector('input')!
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '01012345678')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => host.querySelector('form')!.requestSubmit())
    expect(host.textContent).toContain('인증번호를 보내지 못했어요')
    expect(host.querySelector('input')!.value).toBe('010-1234-5678')
    act(() => root.unmount())
  })
})
