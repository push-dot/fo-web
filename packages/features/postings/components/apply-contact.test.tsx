// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ApplyContact from './apply-contact'
import { CONTACT_CODE, takenCopy } from '../utils/apply-contact'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const api = vi.hoisted(() => ({ send: vi.fn(), verify: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  contactPhoneSend: api.send,
  meVerifyContactPhone: api.verify,
}))

const type = async (input: HTMLInputElement | null | undefined, value: string) => {
  if (!input) throw new Error('input not found')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const submit = async (input: HTMLInputElement | null | undefined) => {
  await act(async () => {
    input?.form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

const button = (label: string) => [...document.querySelectorAll('button')].find((item) => item.textContent === label)

describe('apply contact with a number another account holds', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  beforeEach(() => {
    api.send.mockReset().mockResolvedValue({ cooldownSeconds: 60, expiresAt: '' })
    api.verify.mockReset()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root?.render(
        <ApplyContact contact={undefined} missing={['PHONE', 'EMAIL']} onClose={() => undefined} onDone={async () => undefined} />,
      )
    })
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
  })

  it.each([true, false])('re-sends the same code with moveDocuments when canMoveDocuments is %s', async (canMoveDocuments) => {
    api.verify
      .mockRejectedValueOnce(new ApiError('phone taken', 'PHONE_TAKEN', 409, { canMoveDocuments }))
      .mockResolvedValueOnce({ phone: '+821012345678', moved: { documents: 0, files: 0 } })
    const phone = document.querySelector<HTMLInputElement>('input[type="tel"]')
    await type(phone, '01012345678')
    await submit(phone)
    const code = document.querySelector<HTMLInputElement>(`input[aria-label="${CONTACT_CODE}"]`)
    await type(code, '123456')
    await submit(code)
    expect(document.body.textContent).toContain(takenCopy(canMoveDocuments).body)
    await act(async () => {
      button(takenCopy(canMoveDocuments).confirm)?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(api.verify).toHaveBeenNthCalledWith(1, { phone: '+821012345678', code: '123456' })
    expect(api.verify).toHaveBeenNthCalledWith(2, { phone: '+821012345678', code: '123456', moveDocuments: true })
    expect(document.body.textContent).toContain('010-1234-5678')
  })
})
