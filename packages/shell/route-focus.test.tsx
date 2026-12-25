// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { CONTENT_ID } from '@web/core/routes/constants'
import ScrollRoot from './scroll-root'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const page = <div id={CONTENT_ID} tabIndex={-1} />

describe('focus after a route change', () => {
  it('moves to the content and reads the title, but not on load or on a query change', async () => {
    const router = createMemoryRouter(
      [{ element: <ScrollRoot />, children: [{ path: '*', handle: { meta: { title: '채용 공고' } }, element: page }] }],
      { initialEntries: ['/'] },
    )
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    await act(async () => root.render(<RouterProvider router={router} />))
    const said = () => host.querySelector('[role="status"]')?.textContent
    expect(document.activeElement).toBe(document.body)

    await act(async () => void (await router.navigate('/?q=a')))
    expect(document.activeElement).toBe(document.body)
    expect(said()).toBe('')

    await act(async () => void (await router.navigate('/jobs')))
    expect(document.activeElement?.id).toBe(CONTENT_ID)
    expect(said()).toBe('채용 공고 · Push')
    act(() => root.unmount())
    host.remove()
  })
})
