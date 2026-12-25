// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import LoginPage from './login-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe('login failure dialog', () => {
  it('puts the focus on the page heading once closed', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    await act(async () => root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[{ pathname: '/login', state: { failed: 'google' } }]}>
          <LoginPage />
        </MemoryRouter>
      </QueryClientProvider>,
    ))
    await act(async () => host.querySelector<HTMLButtonElement>('[role="dialog"] button')!.click())
    expect(document.activeElement).toBe(host.querySelector('h1'))
    act(() => root.unmount())
    host.remove()
  })
})
