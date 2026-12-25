import { legalEffectiveLabel, type LegalBlock } from '@push/shared'
import { z } from 'zod/v4'
import { LEGAL_PATH, type LegalKind } from '../src/pages/legal/constants'
import { asksLegalStatus, legalView, type LegalSegment, type ReleaseStatus } from '../src/pages/legal/legal-view'
import { LEGAL_VERSION_14 } from '../src/shared/api/legal-versions'
import { LEGAL_STATUS_CACHE_KEY, LEGAL_STATUS_CACHE_SECONDS, LEGAL_STATUS_TIMEOUT_MS, NOT_FOUND } from './constants'
import { escapeHtml, type PageContent } from './html'
import { getData } from './postings'
import { NOT_FOUND_META } from './routes'

export type LegalAddress = { kind: LegalKind; version: string | undefined }

const releaseStatus = z.object({
  version: z.string(),
  effectiveOn: z.iso.date(),
  previous: z.object({ version: z.string() }).nullable(),
})

export const legalAddress = (path: string): LegalAddress | null => {
  for (const [kind, base] of Object.entries(LEGAL_PATH) as [LegalKind, string][]) {
    if (path === base) return { kind, version: undefined }
    if (path.startsWith(`${base}/`)) return { kind, version: path.slice(base.length + 1) }
  }
  return null
}

const edgeCache = () => (globalThis as { caches?: { default?: Cache } }).caches?.default

const fetchStatus = async (): Promise<ReleaseStatus | undefined> => {
  const cache = edgeCache()
  const kept = await cache?.match(LEGAL_STATUS_CACHE_KEY)
  if (kept) return releaseStatus.parse(await kept.json())
  const { data } = await getData('legal', releaseStatus, LEGAL_STATUS_TIMEOUT_MS)
  if (!data) return undefined
  await cache?.put(
    LEGAL_STATUS_CACHE_KEY,
    new Response(JSON.stringify(data), { headers: { 'Cache-Control': `max-age=${LEGAL_STATUS_CACHE_SECONDS}` } }),
  )
  return data
}

const tag = (name: string, content: string) => `<${name}>${content}</${name}>`

const textTag = (name: string, text: string) => tag(name, escapeHtml(text))

const row = (cell: 'th' | 'td', values: readonly string[]) => tag('tr', values.map((value) => textTag(cell, value)).join(''))

const blockHtml = (block: LegalBlock) => {
  if (block.kind === 'paragraph') return textTag('p', block.text)
  if (block.kind === 'list') return tag(block.ordered ? 'ol' : 'ul', block.items.map((item) => textTag('li', item)).join(''))
  return tag('table', tag('thead', row('th', block.columns)) + tag('tbody', block.rows.map((cells) => row('td', cells)).join('')))
}

const segmentHtml = ({ text, to }: LegalSegment) => (to ? `<a href="${escapeHtml(to)}">${escapeHtml(text)}</a>` : escapeHtml(text))

const built = new Map<string, string>()

const legalHtml = ({ kind, version }: LegalAddress, status: ReleaseStatus | undefined) => {
  const key = [kind, version, status?.version, status?.effectiveOn, status?.previous?.version].join(' ')
  const kept = built.get(key)
  if (kept) return kept
  const { doc, notes } = legalView(kind, version, status)
  const html = tag(
    'article',
    [
      textTag('h1', doc.title),
      textTag('p', legalEffectiveLabel(doc)),
      ...notes.map((segments) => tag('p', segments.map(segmentHtml).join(''))),
      ...doc.intro.map(blockHtml),
      ...doc.articles.map((article) => tag('section', textTag('h2', article.heading) + article.blocks.map(blockHtml).join(''))),
    ].join(''),
  )
  built.set(key, html)
  return html
}

export const legalPage = async (address: LegalAddress, page: PageContent): Promise<PageContent> => {
  const status = asksLegalStatus(address.kind, address.version) ? await fetchStatus() : undefined
  if (address.version === LEGAL_VERSION_14 && status?.version !== LEGAL_VERSION_14) {
    return { status: NOT_FOUND, meta: { ...NOT_FOUND_META, path: page.meta.path }, body: '' }
  }
  return { ...page, body: legalHtml(address, status), keepNoscript: true }
}
