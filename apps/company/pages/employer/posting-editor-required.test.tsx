// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const create = vi.hoisted(() => vi.fn())

vi.mock('../../../../packages/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/postings/api/fetchers')>()),
  postingsCreate: create,
}))

const roots: Root[] = []

const open = async (state: Record<string, unknown>) => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={createMemoryRouter([{ path: '/new', element: <PostingEditorPage /> }], { initialEntries: [{ pathname: '/new', state }] })} />
      </QueryClientProvider>,
    ),
  )
  await act(async () => container.querySelector('form')?.requestSubmit())
  return container
}

const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })

beforeEach(() => vi.clearAllMocks())
afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

describe('a new posting without what the server asks for', () => {
  it('says so at the place and the description, and goes to the first', async () => {
    const container = await open({ title: '검사' })
    const place = container.querySelector<HTMLInputElement>('input[maxlength="80"]')!
    expect(place.closest('label')?.querySelector('[role=alert]')?.textContent).toBe('근무지를 적어 주세요.')
    expect(container.querySelector('textarea[aria-invalid] + [role=alert]')?.textContent).toBe('하는 일을 적어 주세요.')
    expect(document.activeElement).toBe(place)
    expect(create).not.toHaveBeenCalled()
    await type(place, '서울')
    expect(place.closest('label')?.querySelector('[role=alert]')).toBeNull()
  })

  it('refuses a description over the length the server takes', async () => {
    const container = await open({ title: '검사', description: '가'.repeat(50_001) })
    expect(container.querySelector('textarea[aria-invalid] + [role=alert]')?.textContent).toBe('하는 일은 50,000자까지 적을 수 있어요.')
    expect(create).not.toHaveBeenCalled()
  })
})
