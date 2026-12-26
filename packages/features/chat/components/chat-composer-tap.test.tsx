// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import ChatComposer from './chat-composer'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const onStop = vi.fn()

const Host = () => {
  const [sending, setSending] = useState(false)
  return (
    <ChatComposer
      text="hello" sending={sending} awaiting={false} applicationId="" people={[]} file={null} pdfLocked={false} accessMode={'FULL' as never}
      onAccessMode={() => undefined} onText={() => undefined} onApplication={() => undefined} onFile={() => undefined}
      onStop={onStop} onSubmit={(event) => { event.preventDefault(); setSending(true) }}
    />
  )
}

const tap = (element: Element) => act(async () => void element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: 340, clientY: 680 })))

describe('the send button that turns into stop', () => {
  it('is not stopped by the second tap of a double tap on send', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    await act(async () => createRoot(host).render(<Host />))

    await tap(host.querySelector('.chat-send')!)
    await tap(host.querySelector('.chat-send')!)

    expect(host.querySelector('.chat-send.stop')).not.toBeNull()
    expect(onStop).not.toHaveBeenCalled()
  })
})
