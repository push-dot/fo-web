// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import Dialog from './dialog'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const onLink = vi.fn()
const onClose = vi.fn()

const Host = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" id="open" onClick={() => setOpen(true)}>open</button>
      {open ? (
        <Dialog label="d" onClose={onClose}>
          <button type="button" id="inside" onClick={onLink}>sign up</button>
        </Dialog>
      ) : null}
    </>
  )
}

const tap = (element: Element) => act(async () => void element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: 100, clientY: 700 })))

describe('dialog', () => {
  it('does nothing with the second tap of the double tap that opened it', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    await act(async () => createRoot(host).render(<Host />))
    await tap(host.querySelector('#open')!)

    await tap(host.querySelector('#inside')!)
    await tap(host.querySelector('.sheet-scrim')!)

    expect(onLink).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })
})
