// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import type { LegalStatus } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReleasedLegalPage from '../src/app/released-legal-page'
import LegalPage from '../src/pages/legal/legal-page'
import { LEGAL_STATUS_CACHE_SECONDS } from './constants'
import { createHandler } from './handler'
import { legalAddress } from './legal'
import { APP_ROUTES } from './routes'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const page = vi.hoisted(() => ({ status: vi.fn() }))

vi.mock('../src/shared/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/shared/api/operations')>()),
  legalStatus: page.status,
}))

const indexHtml = readFileSync('index.html', 'utf8')
const handler = createHandler(readFileSync('public/_headers', 'utf8'))
const env = { ASSETS: { fetch: async () => new Response(indexHtml, { headers: { 'Content-Type': 'text/html' } }) } }

const released = (version: string): LegalStatus => {
  const document = { version, effectiveOn: '2027-02-20', url: 'https://push.devcyjoon.tech/terms' }
  return {
    version,
    effectiveOn: '2027-02-20',
    documents: { termsOfService: document, privacyPolicy: document, privacyConsent: document, marketingConsent: document, paidTerms: document },
    previous: version === '1.4' ? { version: '1.3', effectiveOn: '2027-01-20', termsOfServiceUrl: '', privacyPolicyUrl: '' } : null,
  }
}

const STATES = [
  ['1.4 published', released('1.4')],
  ['1.4 not published', released('1.3')],
  ['status request failed', null],
] as const

const ADDRESSES = APP_ROUTES.map((route) => route.path).filter((path) => legalAddress(path))

const serve = (status: LegalStatus | null) => {
  const api = vi.fn(async () => (status ? Response.json({ data: status }) : new Response(null, { status: 500 })))
  vi.stubGlobal('fetch', api)
  if (status) page.status.mockResolvedValue(status)
  else page.status.mockRejectedValue(new Error('down'))
  return api
}

const get = (path: string, init?: RequestInit) => handler.fetch(new Request(`https://x.test${path}`, init), env)

const served = async (path: string) => {
  const response = await get(path)
  const html = await response.text()
  const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? ''
  const box = document.createElement('div')
  box.innerHTML = noscript
  return { response, html, article: box.querySelector('article') }
}

const hrefs = (node: Element | null | undefined) => [...(node?.querySelectorAll('a') ?? [])].map((link) => link.getAttribute('href'))

const rendered = async (path: string) => {
  const { kind, version } = legalAddress(path)!
  const container = document.createElement('div')
  const root = createRoot(container)
  await act(async () => {
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          {version === '1.4' ? <ReleasedLegalPage kind={kind} version={version} /> : <LegalPage kind={kind} version={version} />}
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
  const article = container.querySelector('article')
  article?.querySelector('nav.tabs')?.remove()
  const result = { text: article?.textContent, links: hrefs(article) }
  act(() => root.unmount())
  return result
}

afterEach(() => {
  vi.unstubAllGlobals()
  page.status.mockReset()
})

describe('legal pages without scripts', () => {
  it('covers every legal address', () => {
    expect(ADDRESSES).toHaveLength(16)
  })

  describe.each(STATES)('%s', (_, status) => {
    it.each(ADDRESSES)('%s says what the rendered page says, word for word', async (path) => {
      serve(status)
      const server = await served(path)
      const browser = await rendered(path)

      if (path.endsWith('/1.4') && status?.version !== '1.4') {
        expect(server.response.status).toBe(status ? 404 : 503)
        expect(server.response.headers.get('Retry-After')).toBe(status ? null : '60')
        expect(server.html.includes('name="robots"')).toBe(Boolean(status))
        expect(server.article).toBeNull()
        expect(server.html).not.toContain('버전 1.4')
        return
      }
      expect(server.response.status).toBe(200)
      expect(browser.text).toBeTruthy()
      expect(server.article?.textContent).toBe(browser.text)
      expect(hrefs(server.article)).toEqual(browser.links)
      expect(server.html).toContain('<p>Push는 JavaScript가 켜져 있어야 이용할 수 있어요.')
    })
  })

  it('uses real table markup', async () => {
    serve(null)
    const { article } = await served('/privacy')

    expect(article?.querySelectorAll('table th').length).toBeGreaterThan(0)
    expect(article?.querySelectorAll('table td').length).toBeGreaterThan(0)
  })

  it('puts the status it used into the page, and nothing when it has none', async () => {
    const element = (html: string) => html.match(/<script type="application\/json" id="push-legal-status">(.*?)<\/script>/)?.[1]
    serve(released('1.4'))
    expect(JSON.parse(element((await served('/terms')).html) ?? '')).toEqual({ version: '1.4', effectiveOn: '2027-02-20', previous: { version: '1.3' } })
    expect(element((await served('/terms/1.3')).html)).toBeUndefined()

    serve(null)
    expect(element((await served('/terms')).html)).toBeUndefined()
  })

  it('asks for the status once and then reads it from the edge cache', async () => {
    const kept = new Map<string, Response>()
    const api = serve(released('1.4'))
    vi.stubGlobal('caches', {
      default: {
        match: async (key: string) => kept.get(key)?.clone(),
        put: async (key: string, response: Response) => void kept.set(key, response),
      },
    })

    await get('/terms')
    await get('/privacy')

    expect(api).toHaveBeenCalledTimes(1)
    expect([...kept.values()][0]?.headers.get('Cache-Control')).toBe(`max-age=${LEGAL_STATUS_CACHE_SECONDS}`)
  })

  it('does not ask for the status on a fixed older version', async () => {
    const api = serve(released('1.4'))

    await get('/privacy/1.3')

    expect(api).not.toHaveBeenCalled()
  })
})
