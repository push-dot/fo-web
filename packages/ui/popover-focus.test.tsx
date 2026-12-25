// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'

import Popover from './popover'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const Host = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <span>
        <button type="button" id="open" onClick={() => setOpen(true)}>open</button>
        {open ? (
          <Popover label="list" onClose={() => setOpen(false)}>
            <button type="button">first</button>
          </Popover>
        ) : null}
      </span>
      <button type="button" id="next">next</button>
    </>
  )
}

describe('popover focus', () => {
  it('gives the focus back to the tapped button when the browser only focused its container', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    host.tabIndex = -1
    const root = createRoot(host)
    await act(async () => root.render(<Host />))
    const open = host.querySelector<HTMLButtonElement>('#open')!

    await act(async () => {
      host.focus()
      open.click()
    })
    await act(async () => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))

    expect(document.activeElement).toBe(open)
    act(() => root.unmount())
    host.remove()
  })

  it('takes the focus, gives it back on Escape and closes when the focus leaves', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    await act(async () => root.render(<Host />))
    const open = host.querySelector<HTMLButtonElement>('#open')!
    const show = () => act(async () => {
      open.focus()
      open.click()
    })

    await show()
    expect(document.activeElement?.textContent).toBe('first')
    await act(async () => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(document.activeElement).toBe(open)

    await show()
    const next = host.querySelector<HTMLButtonElement>('#next')!
    await act(async () => next.focus())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(next)
    act(() => root.unmount())
    host.remove()
  })
})
