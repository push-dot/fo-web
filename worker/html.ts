export type PageMeta = { title: string; description: string; url: string; image: string | null }

export type PageContent = { status?: number; meta: PageMeta | null; noindex?: boolean; body: string }

type HeadTag = { existing: RegExp; html: string }

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char)

const metaTag = (attribute: 'name' | 'property', key: string, content: string): HeadTag => ({
  existing: new RegExp(`<meta\\b[^>]*\\b${attribute}="${key}"[^>]*>\\s*`, 'g'),
  html: `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`,
})

const metaTags = ({ title, description, url, image }: PageMeta): HeadTag[] => [
  { existing: /<title>[\s\S]*?<\/title>\s*/g, html: `<title>${escapeHtml(title)}</title>` },
  metaTag('name', 'description', description),
  { existing: /<link\b[^>]*\brel="canonical"[^>]*>\s*/g, html: `<link rel="canonical" href="${escapeHtml(url)}" />` },
  metaTag('property', 'og:type', 'website'),
  metaTag('property', 'og:title', title),
  metaTag('property', 'og:description', description),
  metaTag('property', 'og:url', url),
  ...(image ? [metaTag('property', 'og:image', image), metaTag('name', 'twitter:card', 'summary_large_image')] : []),
  metaTag('name', 'twitter:title', title),
  metaTag('name', 'twitter:description', description),
]

const headTags = ({ meta, noindex }: PageContent) => [
  ...(meta ? metaTags(meta) : []),
  ...(noindex ? [metaTag('name', 'robots', 'noindex')] : []),
]

export const withContent = (html: string, content: PageContent) => {
  const tags = headTags(content)
  const head = tags.length
    ? tags
        .reduce((text, tag) => text.replace(tag.existing, ''), html)
        .replace('</head>', () => `  ${tags.map((tag) => tag.html).join('\n    ')}\n  </head>`)
    : html
  return content.body ? head.replace(/<body([^>]*)>/, (open) => `${open}\n    <noscript>${content.body}</noscript>`) : head
}
