// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { sessionStore } from '../../../shared/auth/session'
import CompanyPanel from './company-panel'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ change: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  companiesMe: () => Promise.resolve({ id: 'c', name: '테스트', role: 'ADMIN', bNo: '3494137767' }),
  changeCompanyLogo: api.change,
}))

describe('a logo over the server limit', () => {
  it('names the limit and is not uploaded', async () => {
    sessionStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u', displayName: '김관리', locale: 'ko', accountType: 'EMPLOYER', companyId: 'c', companyRole: 'ADMIN' } })
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <CompanyPanel />
          </MemoryRouter>
        </QueryClientProvider>,
      ),
    )
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    const input = container.querySelector<HTMLInputElement>('input[type=file]')
    if (!input) throw new Error('no file input')
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    Object.defineProperty(file, 'size', { value: (10 << 20) + 1 })
    Object.defineProperty(input, 'files', { value: [file] })
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))

    expect(document.body.textContent).toContain('사진은 10MB까지 올릴 수 있어요.')
    expect(api.change).not.toHaveBeenCalled()
    act(() => root.unmount())
    sessionStore.clear()
  })
})
