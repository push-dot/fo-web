// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import QrPanel from './qr-panel'

describe('QrPanel', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('loads the QR code lazily and shows its line', async () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <QrPanel
          value="https://push.devcyjoon.tech/invite/ABCD1234"
          label="초대 링크 QR 코드"
          line="iPhone 카메라로 QR 코드를 찍어 주세요."
          linkText="https://push.devcyjoon.tech/invite/ABCD1234"
        />,
      )
    })

    await vi.waitFor(() => expect(container?.querySelector('[role="img"]')).not.toBeNull())
    expect(container.textContent).toContain('iPhone 카메라로 QR 코드를 찍어 주세요.')
  })
})
