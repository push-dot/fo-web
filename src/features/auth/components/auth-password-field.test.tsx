// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'

import AuthPasswordField from './auth-password-field'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe('password field error', () => {
  it('describes the field and is not part of its name', () => {
    const host = document.createElement('div')
    const root = createRoot(host)
    act(() => root.render(<AuthPasswordField value="" onChange={() => {}} autoComplete="off" label="비밀번호" error="틀렸어요" />))
    const input = host.querySelector('input')!
    const textOf = (attribute: string) => host.querySelector(`[id="${input.getAttribute(attribute)}"]`)?.textContent
    expect(textOf('aria-labelledby')).toBe('비밀번호')
    expect(textOf('aria-describedby')).toBe('틀렸어요')
    act(() => root.unmount())
  })
})
