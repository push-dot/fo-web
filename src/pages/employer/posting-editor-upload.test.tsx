// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ create: vi.fn() }))

vi.mock('../../features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/postings/api/fetchers')>()),
  postingsCreate: api.create,
  uploadsImage: () => new Promise(() => undefined),
}))

describe('saving while the image is still uploading', () => {
  it('waits, so the posting is not saved without the picture', async () => {
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <RouterProvider router={createMemoryRouter([{ path: '/', element: <PostingEditorPage /> }], { initialEntries: [{ pathname: '/', state: { title: '검사' } }] })} />
        </QueryClientProvider>,
      ),
    )
    const input = container.querySelector<HTMLInputElement>('input[type=file]')
    if (!input) throw new Error('no file input')
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'a.png', { type: 'image/png' })] })
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    await act(async () => container.querySelector('form')?.requestSubmit())

    expect(api.create).not.toHaveBeenCalled()
    expect([...container.querySelectorAll<HTMLButtonElement>('button[form=posting-form]')].every((button) => button.disabled)).toBe(true)
    act(() => root.unmount())
  })
})
