// @vitest-environment happy-dom
import type { LegalStatus } from '@push/api-client'
import { LEGAL_DOCUMENTS, LEGAL_DOCUMENTS_11, LEGAL_VERSION, legalDocuments14, legalEffectiveLabel } from '@push/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EARLIEST_VERSION_NOTICE, appliesFromNotice, previousVersionLink, type LegalKind } from './constants'
import LegalPage from './legal-page'

const legal = vi.hoisted(() => ({ status: vi.fn() }))

vi.mock('../../../packages/core/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/core/api/operations')>()),
  legalStatus: legal.status,
}))

const html = (kind: LegalKind, version?: string) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <LegalPage kind={kind} version={version} />
      </MemoryRouter>
    </QueryClientProvider>,
  )

const status = (version: string): LegalStatus => ({
  version,
  effectiveOn: '2027-01-20',
  documents: {
    termsOfService: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/terms/${version}` },
    privacyPolicy: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/privacy/${version}` },
    privacyConsent: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/privacy-consent/${version}` },
    marketingConsent: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/marketing-consent/${version}` },
    paidTerms: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/paid-terms/${version}` },
  },
  previous: null,
})

let root: Root | undefined
let container: HTMLDivElement | undefined

const mount = async (kind: LegalKind, version?: string) => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root?.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <LegalPage kind={kind} version={version} />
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
  root = undefined
  container = undefined
  legal.status.mockReset()
})

const CASES = [
  { kind: 'terms', doc: LEGAL_DOCUMENTS.termsOfService },
  { kind: 'privacy', doc: LEGAL_DOCUMENTS.privacyPolicy },
  { kind: 'privacyConsent', doc: LEGAL_DOCUMENTS.privacyConsent },
  { kind: 'marketingConsent', doc: LEGAL_DOCUMENTS.marketingConsent },
  { kind: 'paidTerms', doc: LEGAL_DOCUMENTS.paidTerms },
] as const

const esc = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;')

describe.each(CASES)('LegalPage $kind', ({ kind, doc }) => {
  const markup = html(kind)

  it('shows the same document the app shows, not a placeholder', () => {
    expect(markup).not.toMatch(/\[조문 내용\]|\[자리 표시\]|원문이 확정되면/)
    expect(markup).toContain(esc(doc.title))
    expect(markup).toContain(legalEffectiveLabel(doc))
    expect(doc.version).toBe(LEGAL_VERSION)
  })

  it('lists every article heading of the shared document in order', () => {
    const headings = [...markup.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((match) => match[1])
    expect(headings).toEqual(doc.articles.map((article) => esc(article.heading)))
  })

  const blocks = doc.articles.flatMap((article) => article.blocks).concat(doc.intro)

  it('renders every paragraph and every list item of the shared document', () => {
    for (const block of blocks) {
      if (block.kind === 'paragraph') expect(markup).toContain(`>${esc(block.text)}</p>`)
      if (block.kind === 'list') {
        const tag = block.ordered ? 'ol' : 'ul'
        const items = block.items.map((item) => `<li>${esc(item)}</li>`).join('')
        expect(markup).toContain(`>${items}</${tag}>`)
      }
    }
  })

  it('renders every table as a real table with column headers and a focusable named scroll region', () => {
    const tables = blocks.filter((block) => block.kind === 'table')
    expect(markup.match(/<table/g)?.length ?? 0).toBe(tables.length)
    const headers = tables.reduce((sum, table) => sum + table.columns.length, 0)
    expect(markup.match(/<th scope="col">/g)?.length ?? 0).toBe(headers)
    const names = [
      ...markup.matchAll(
        /<div class="biz-table-wrap" role="region" aria-label="([^"]+ 표( \d+)?)" tabindex="0">/g,
      ),
    ].map((match) => match[1])
    expect(names).toHaveLength(tables.length)
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('LegalPage operator facts', () => {
  it('names the privacy officer and the support mailbox', () => {
    const markup = html('privacy')
    expect(markup).toContain('채영준')
    expect(markup).toContain('support@push.devcyjoon.tech')
  })
})

describe('LegalPage version source', () => {
  it('shows the built document when /legal rejects', async () => {
    legal.status.mockRejectedValue(new Error('down'))
    const page = await mount('terms')
    expect(page.textContent).toContain(LEGAL_DOCUMENTS.termsOfService.title)
    expect(page.textContent).toContain(legalEffectiveLabel(LEGAL_DOCUMENTS.termsOfService))
  })

  it('shows the built document while /legal never answers', async () => {
    legal.status.mockImplementation(() => new Promise(() => {}))
    const page = await mount('privacy')
    expect(page.textContent).toContain(LEGAL_DOCUMENTS.privacyPolicy.title)
    expect(page.textContent).toContain(legalEffectiveLabel(LEGAL_DOCUMENTS.privacyPolicy))
  })

  it('shows the built document when /legal answers a version this build does not have', async () => {
    legal.status.mockResolvedValue(status('9.9'))
    const page = await mount('terms')
    expect(page.textContent).toContain(LEGAL_DOCUMENTS.termsOfService.title)
    expect(page.textContent).toContain(legalEffectiveLabel(LEGAL_DOCUMENTS.termsOfService))
    expect(LEGAL_DOCUMENTS.termsOfService.version).toBe(LEGAL_VERSION)
  })
})

const released = (previous: boolean): LegalStatus => ({
  ...status('1.4'),
  effectiveOn: '2027-02-20',
  previous: previous
    ? { version: '1.3', effectiveOn: '2027-01-20', termsOfServiceUrl: 'https://push.devcyjoon.tech/terms/1.3', privacyPolicyUrl: 'https://push.devcyjoon.tech/privacy/1.3' }
    : null,
})

const DOCS_14 = legalDocuments14('2027-02-20')

describe('LegalPage once the server publishes 1.4', () => {
  it.each([
    { kind: 'terms', version: undefined, doc: DOCS_14.termsOfService },
    { kind: 'privacy', version: undefined, doc: DOCS_14.privacyPolicy },
    { kind: 'terms', version: '1.4', doc: DOCS_14.termsOfService },
    { kind: 'privacy', version: '1.4', doc: DOCS_14.privacyPolicy },
  ] as const)('shows 1.4 $kind ($version) with the server date and a link to 1.3', async ({ kind, version, doc }) => {
    legal.status.mockResolvedValue(released(true))
    const page = await mount(kind, version)
    expect(page.textContent).toContain(legalEffectiveLabel(doc))
    expect(page.textContent).toContain(appliesFromNotice('2027-02-20'))
    const link = [...page.querySelectorAll('a')].find((item) => item.textContent === previousVersionLink('1.3'))
    expect(link?.getAttribute('href')).toBe(`/${kind}/1.3`)
  })

  it.each([
    { kind: 'privacyConsent', path: '/privacy-consent/1.3' },
    { kind: 'marketingConsent', path: '/marketing-consent/1.3' },
  ] as const)('gives the $kind page the same date line and link to 1.3', async ({ kind, path }) => {
    legal.status.mockResolvedValue(released(true))
    const page = await mount(kind)
    expect(page.textContent).toContain(appliesFromNotice('2027-02-20'))
    expect([...page.querySelectorAll('a')].find((item) => item.textContent === previousVersionLink('1.3'))?.getAttribute('href')).toBe(path)
  })

  it('formats the effective date in Korean', () => {
    expect(appliesFromNotice('2027-02-20')).toContain('2027년 2월 20일부터')
  })

  it('holds the notice space only until the status arrives', async () => {
    let answer: (value: LegalStatus) => void = () => {}
    legal.status.mockReturnValue(new Promise<LegalStatus>((resolve) => (answer = resolve)))
    const page = await mount('terms')
    expect(page.querySelector('.legal-notice-hold')?.getAttribute('aria-hidden')).toBe('true')
    await act(async () => answer(released(true)))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(page.querySelector('.legal-notice-hold')).toBeNull()
    expect(page.textContent).toContain(appliesFromNotice('2027-02-20'))
  })

  it('shows no older version notice without a previous version', async () => {
    legal.status.mockResolvedValue(released(false))
    const page = await mount('terms')
    expect(page.textContent).toContain(legalEffectiveLabel(DOCS_14.termsOfService))
    expect(page.textContent).not.toContain(appliesFromNotice('2027-02-20'))
  })

  it('keeps 1.3 on a 1.3 address', async () => {
    legal.status.mockResolvedValue(released(true))
    const page = await mount('terms', '1.3')
    expect(page.textContent).toContain(legalEffectiveLabel(LEGAL_DOCUMENTS.termsOfService))
    expect(page.textContent).not.toContain(appliesFromNotice('2027-02-20'))
  })

  it('keeps the paid terms at 1.3', async () => {
    legal.status.mockResolvedValue(released(true))
    const page = await mount('paidTerms')
    expect(page.textContent).toContain(legalEffectiveLabel(LEGAL_DOCUMENTS.paidTerms))
  })
})

describe('LegalPage version 1.1', () => {
  it.each([
    { kind: 'terms', doc: LEGAL_DOCUMENTS_11.termsOfService },
    { kind: 'privacy', doc: LEGAL_DOCUMENTS_11.privacyPolicy },
  ] as const)('shows the $kind text with its date and who it applies to', ({ kind, doc }) => {
    const markup = html(kind, '1.1')
    expect(markup).toContain('시행일 2026년 12월 20일 · 버전 1.1')
    expect(markup).toContain('이 문서는 2027년 1월 19일까지, 버전 1.3이나 1.4에 동의하지 않은 분에게 적용돼요.')
    expect(markup).toContain(EARLIEST_VERSION_NOTICE)
    expect([...markup.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((match) => match[1])).toEqual(doc.articles.map((article) => esc(article.heading)))
  })

  it.each(['terms', 'privacy'] as const)('is linked from the 1.3 and 1.4 %s pages', async (kind) => {
    expect(html(kind, '1.3')).toMatch(new RegExp(`href="/${kind}/1\\.1"[^>]*>${previousVersionLink('1.1')}</a>`))
    legal.status.mockResolvedValue(released(true))
    const page = await mount(kind)
    expect([...page.querySelectorAll('.legal-date a')].map((link) => link.getAttribute('href'))).toEqual([`/${kind}/1.3`, `/${kind}/1.1`])
  })

  it('is not linked from the consent or paid pages', () => {
    for (const kind of ['privacyConsent', 'marketingConsent', 'paidTerms'] as const) expect(html(kind, '1.3')).not.toContain(previousVersionLink('1.1'))
  })
})

describe('LegalPage with the status the server put in the page', () => {
  const serve = (text: string) => {
    const element = document.createElement('script')
    element.type = 'application/json'
    element.id = 'push-legal-status'
    element.textContent = text
    document.head.appendChild(element)
  }

  afterEach(() => {
    document.getElementById('push-legal-status')?.remove()
  })

  it('shows the notice at once, still asks the API and follows its answer', async () => {
    serve(JSON.stringify(released(true)))
    let answer: (value: LegalStatus) => void = () => {}
    legal.status.mockReturnValue(new Promise<LegalStatus>((resolve) => (answer = resolve)))
    const page = await mount('terms')

    expect(page.querySelector('.legal-notice-hold')).toBeNull()
    expect(page.textContent).toContain(appliesFromNotice('2027-02-20'))
    expect(legal.status).toHaveBeenCalledTimes(1)

    await act(async () => answer(released(false)))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(page.textContent).not.toContain(appliesFromNotice('2027-02-20'))
  })

  it('keeps the served notice when the API cannot be asked', async () => {
    serve(JSON.stringify(released(true)))
    legal.status.mockRejectedValue(new Error('down'))
    const page = await mount('terms')

    expect(page.textContent).toContain(appliesFromNotice('2027-02-20'))
  })

  it.each(['{', 'null', '{"version":"1.4","effectiveOn":"soon","previous":null}'])('ignores a broken element %s', async (text) => {
    serve(text)
    legal.status.mockReturnValue(new Promise<LegalStatus>(() => {}))
    const page = await mount('terms')

    expect(page.querySelector('.legal-notice-hold')).not.toBeNull()
  })
})
