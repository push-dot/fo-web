// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import { useSingleFlight } from './use-single-flight'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe('useSingleFlight', () => {
  it('sends once until the first one settles', () => {
    const mutate = vi.fn<(value: string, options: { onSettled: () => void }) => void>()
    let send: (value: string) => void = () => undefined
    const Probe = () => {
      send = useSingleFlight(mutate)
      return null
    }
    const root = createRoot(document.createElement('div'))
    act(() => root.render(<Probe />))
    send('a')
    send('a')
    expect(mutate).toHaveBeenCalledTimes(1)
    mutate.mock.calls[0]?.[1].onSettled()
    send('b')
    expect(mutate).toHaveBeenCalledTimes(2)
    act(() => root.unmount())
  })
})
