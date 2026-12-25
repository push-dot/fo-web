// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe('Enter in the posting editor', () => {
  it('does not publish from the title, the location or the deadline', async () => {
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <RouterProvider router={createMemoryRouter([{ path: '/', element: <PostingEditorPage /> }])} />
        </QueryClientProvider>,
      ),
    )
    const inputs = [...container.querySelectorAll<HTMLInputElement>('#posting-form input')]
    expect(inputs.length).toBeGreaterThanOrEqual(3)
    for (const input of inputs) {
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      act(() => void input.dispatchEvent(enter))
      expect(enter.defaultPrevented).toBe(true)
    }
    const file = container.querySelector('#posting-form')?.appendChild(Object.assign(document.createElement('input'), { type: 'file' }))
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    act(() => void file?.dispatchEvent(enter))
    expect(enter.defaultPrevented).toBe(false)
    act(() => root.unmount())
  })
})
