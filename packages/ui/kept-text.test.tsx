// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

import { KEPT_COPY } from './constants'
import KeptText from './kept-text'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock('../core/utils/copy-text', () => ({ copyText: async () => false }))

it('says how to copy by hand when copying fails', async () => {
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  await act(async () => root.render(<KeptText text="쓰던 것" />))
  await act(async () => host.querySelector('button')?.click())
  expect(host.querySelector('[role="status"]')?.textContent).toBe(KEPT_COPY.failed)
  act(() => root.unmount())
  host.remove()
})
