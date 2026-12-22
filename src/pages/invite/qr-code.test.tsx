// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import QrCode from './qr-code'

describe('QrCode', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('draws one labelled black-on-white image with a four module quiet zone', async () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(createElement(QrCode, { value: 'https://push.devcyjoon.tech/invite/ABCD1234', label: '초대 링크 QR 코드' }))
    })

    const image = container.querySelector('[role="img"]')
    expect(image?.getAttribute('aria-label')).toBe('초대 링크 QR 코드')
    const svg = image?.querySelector('svg')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    const viewBox = svg?.getAttribute('viewBox')?.split(' ').map(Number) ?? []
    expect(viewBox[2]).toBe(viewBox[3])
    expect(viewBox[2]! % 1).toBe(0)
    expect(svg?.querySelector('rect')?.getAttribute('fill')).toBe('#ffffff')
    expect(svg?.querySelector('path')?.getAttribute('fill')).toBe('#000000')
    expect(svg?.querySelector('path')?.getAttribute('d')?.startsWith('M4 4')).toBe(true)
    expect(image?.textContent).toBe('')
  })
})
