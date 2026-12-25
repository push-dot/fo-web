import { DEFAULT_DESCRIPTION, JSON_LD_ID, SITE_ORIGIN } from '../src/shared/seo/constants'
import { jsonLdText } from '../src/shared/seo/json-ld'
import { addressed, pageTitle, shareImage, type PageMeta } from '../src/shared/seo/page-meta'
import { pageOrigin } from '../src/shared/config/side'

export type PageContent = { status?: number; meta: PageMeta; body: string; head?: string; keepNoscript?: boolean; retryAfter?: number }

type HeadTag = { existing: RegExp; html: string }

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char)

const metaTag = (attribute: 'name' | 'property', key: string, content: string): HeadTag => ({
  existing: new RegExp(`<meta\\b[^>]*\\b${attribute}="${key}"[^>]*>\\s*`, 'g'),
  html: `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`,
})

const headTags = (meta: PageMeta, at: URL): HeadTag[] => {
  const title = pageTitle(meta.title, meta.absoluteTitle)
  const description = meta.description ?? DEFAULT_DESCRIPTION
  const url = `${pageOrigin(at, meta.path)}${meta.path ?? '/'}`
  const share = shareImage(meta)
  const imageSize = (key: 'width' | 'height') => {
    const tag = metaTag('property', `og:image:${key}`, String(share[key]))
    return share[key] ? tag : { ...tag, html: '' }
  }
  return [
    { existing: /<title>[\s\S]*?<\/title>\s*/g, html: `<title>${escapeHtml(title)}</title>` },
    metaTag('name', 'description', description),
    metaTag('property', 'og:title', title),
    metaTag('property', 'og:description', description),
    metaTag('property', 'og:url', url),
    metaTag('property', 'og:image', new URL(share.path, pageOrigin(at)).href),
    imageSize('width'),
    imageSize('height'),
    metaTag('name', 'twitter:card', share.card),
    metaTag('name', 'twitter:title', title),
    metaTag('name', 'twitter:description', description),
    { existing: /<link\b[^>]*\brel="canonical"[^>]*>\s*/g, html: `<link rel="canonical" href="${escapeHtml(url)}" />` },
    { ...metaTag('name', 'robots', 'noindex'), html: meta.noindex ? metaTag('name', 'robots', 'noindex').html : '' },
    {
      existing: new RegExp(`<script\\b[^>]*\\bid="${JSON_LD_ID}"[^>]*>[\\s\\S]*?<\\/script>\\s*`, 'g'),
      html: meta.jsonLd ? `<script type="application/ld+json" id="${JSON_LD_ID}">${jsonLdText(addressed(meta.jsonLd, url))}</script>` : '',
    },
  ]
}

export const splitAtRoot = (html: string) => {
  const at = html.indexOf('<div id="root">')
  return at < 0 ? null : ([html.slice(0, at), html.slice(at)] as const)
}

export const withContent = (html: string, { meta, body, head: extra, keepNoscript }: PageContent, at = new URL(SITE_ORIGIN)) => {
  const tags = headTags(meta, at)
  const head = tags
    .reduce((text, tag) => text.replace(tag.existing, ''), html)
    .replace('</head>', () => `  ${[...tags.map((tag) => tag.html), extra].filter(Boolean).join('\n    ')}\n  </head>`)
  if (!body) return head
  const existing = /<noscript>([\s\S]*?)<\/noscript>/
  const noscript = (kept: string) => `<noscript>${body}${keepNoscript && kept ? `<p>${kept}</p>` : ''}</noscript>`
  return existing.test(head)
    ? head.replace(existing, (_, kept: string) => noscript(kept))
    : head.replace(/<body([^>]*)>/, (open) => `${open}\n    ${noscript('')}`)
}
