// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import ErrorScreen from './error-screen'
import RouteError from './route-error'

describe('ErrorScreen', () => {
  it('retry button runs onRetry', () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const onRetry = vi.fn()
    const host = document.createElement('div')
    const root = createRoot(host)
    act(() => root.render(<ErrorScreen onRetry={onRetry} />))
    const buttons = host.querySelectorAll('button')
    expect(buttons).toHaveLength(1)
    act(() => buttons[0]?.click())
    expect(onRetry).toHaveBeenCalledOnce()
    act(() => root.unmount())
  })

  it('replaces the previous page meta with a noindex error title', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    document.title = '로그인 · Push'
    const root = createRoot(document.createElement('div'))
    const router = createMemoryRouter([
      {
        path: '/',
        element: <p>page</p>,
        loader: () => {
          throw new Error('boom')
        },
        errorElement: <RouteError />,
      },
    ])
    await act(async () => root.render(<RouterProvider router={router} />))
    expect(document.title).toBe('문제가 생겼어요 · Push')
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
    act(() => root.unmount())
  })

  it('loads the page again when the network comes back', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {})
    const root = createRoot(document.createElement('div'))
    const router = createMemoryRouter([
      { path: '/', element: <p>page</p>, loader: () => Promise.reject(new Error('chunk')), errorElement: <RouteError /> },
    ])
    await act(async () => root.render(<RouterProvider router={router} />))
    expect(reload).not.toHaveBeenCalled()
    act(() => void window.dispatchEvent(new Event('online')))
    expect(reload).toHaveBeenCalledOnce()
    act(() => root.unmount())
  })
})
