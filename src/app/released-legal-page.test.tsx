// @vitest-environment happy-dom
import { ApiError, type LegalStatus } from '@push/api-client'
import { legalDocuments14, legalEffectiveLabel } from '@push/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { NOT_FOUND } from '@web/pages/not-found/constants'
import ReleasedLegalPage from './released-legal-page'

const legal = vi.hoisted(() => ({ status: vi.fn() }))

vi.mock('../../packages/core/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/core/api/operations')>()),
  legalStatus: legal.status,
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const status = (version: string) => ({ version, effectiveOn: '2027-02-20', previous: null }) as unknown as LegalStatus

const DOCS_14 = legalDocuments14('2027-02-20')

const CASES = [
  { kind: 'terms', doc: DOCS_14.termsOfService },
  { kind: 'privacy', doc: DOCS_14.privacyPolicy },
  { kind: 'privacyConsent', doc: DOCS_14.privacyConsent },
  { kind: 'marketingConsent', doc: DOCS_14.marketingConsent },
] as const

let root: Root | undefined
let container: HTMLDivElement | undefined

const mount = async (kind: (typeof CASES)[number]['kind']) => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root?.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <ReleasedLegalPage kind={kind} version="1.4" />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return container
}

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  legal.status.mockReset()
  document.head.innerHTML = ''
})

describe.each(CASES)('1.4 address for $kind', ({ kind, doc }) => {
  it.each([
    ['the server still publishes 1.3', () => legal.status.mockResolvedValue(status('1.3'))],
    ['the server answers 404', () => legal.status.mockRejectedValue(new ApiError('not found', 'NOT_FOUND', 404, null))],
  ])('stays closed while %s', async (_, arrange) => {
    arrange()
    const page = await mount(kind)
    expect(page.textContent).toContain(NOT_FOUND.title)
    expect(page.querySelector('article')).toBeNull()
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
  })

  it('asks to try again when the status could not be read, then opens', async () => {
    legal.status.mockRejectedValueOnce(new ApiError('offline', 'NETWORK_ERROR', 0, null)).mockResolvedValue(status('1.4'))
    const page = await mount(kind)
    expect(page.textContent).not.toContain(NOT_FOUND.title)
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
    await act(async () => {
      [...page.querySelectorAll('button')].find((button) => button.textContent === '다시 시도')?.click()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(page.textContent).toContain(legalEffectiveLabel(doc))
  })

  it('draws nothing until the server answers', async () => {
    legal.status.mockImplementation(() => new Promise(() => {}))
    const page = await mount(kind)
    expect(page.textContent).toBe('')
  })

  it('opens once the server publishes 1.4', async () => {
    legal.status.mockResolvedValue(status('1.4'))
    const page = await mount(kind)
    expect(page.textContent).toContain(legalEffectiveLabel(doc))
  })
})
