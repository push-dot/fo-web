// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { LEGAL_OPERATOR } from '@push/shared'
import { MASKED_NOTICE } from '@web/core/config/masking'
import OriginalRemovedNotice from './original-removed-notice'

describe('OriginalRemovedNotice', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const render = async (again: boolean) => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(createElement(OriginalRemovedNotice, { again, file: { originalRemovedReason: 'RESIDENT_NUMBER' } }))
    })
  }

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('shows only the notice the first time', async () => {
    await render(false)

    expect(container?.textContent).toBe(MASKED_NOTICE)
    expect(container?.querySelector('a')).toBeNull()
  })

  it('adds the support mail link for a repeat without naming the file', async () => {
    await render(true)

    expect(container?.textContent).toContain(MASKED_NOTICE)
    expect(container?.textContent).toContain(`번호가 아니라면 ${LEGAL_OPERATOR.contactEmail}로 알려 주세요.`)
    const mail = container?.querySelector('a')
    expect(mail?.getAttribute('href')).toBe(`mailto:${LEGAL_OPERATOR.contactEmail}`)
    expect(mail?.textContent).toBe(LEGAL_OPERATOR.contactEmail)
  })
})
