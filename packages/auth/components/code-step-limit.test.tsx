// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

import CodeStep, { type CodeCopy } from './code-step'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const copy: CodeCopy = { title: '코드', leadTail: '', placeholder: '코드 6자리', resend: '다시 받기', change: '바꾸기', wrong: '틀림', expired: '만료', limitTitle: () => '한도', limitDetail: '새 코드' }
const limited = new ApiError('too many attempts', 'RATE_LIMITED', 429, { reason: 'TOO_MANY_ATTEMPTS', maxAttempts: 5 })

const atLimit = async (cooldownSeconds: number) => {
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () =>
    root.render(<CodeStep target="a@b.kr" copy={copy} cooldownSeconds={cooldownSeconds} onVerify={() => Promise.reject(limited)} onResend={async () => 60} onChange={() => {}} />),
  )
  const input = document.querySelector('input')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '123456')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => input.form!.requestSubmit())
  return { root, input, submit: document.querySelector<HTMLButtonElement>('button[type=submit]')! }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('a code step at its limit', () => {
  it('does not offer a new code as a live button while the wait runs', async () => {
    const { root, submit } = await atLimit(60)
    expect(submit.textContent).toBe('다시 받기')
    expect(submit.disabled).toBe(true)
    act(() => root.unmount())
  })

  it('puts the cursor back in the box after a new code', async () => {
    const { root, input, submit } = await atLimit(0)
    submit.focus()
    await act(async () => submit.click())
    expect(input.disabled).toBe(false)
    expect(document.activeElement).toBe(input)
    act(() => root.unmount())
  })
})
