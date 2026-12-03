export type PageMeta = { title: string; description: string; url: string; image: string | null }

export type PageContent = { meta: PageMeta | null; body: string }

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

const REPLACED_HEAD = [
  /<title>[\s\S]*?<\/title>\s*/g,
  /<meta\b[^>]*\b(?:name|property)="(?:description|og:[\w:]+|twitter:[\w:]+)"[^>]*>\s*/g,
  /<link\b[^>]*\brel="canonical"[^>]*>\s*/g,
]

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char)

const metaTag = (key: 'name' | 'property', name: string, content: string) =>
  `<meta ${key}="${name}" content="${escapeHtml(content)}" />`

const headTags = ({ title, description, url, image }: PageMeta) =>
  [
    `<title>${escapeHtml(title)}</title>`,
    metaTag('name', 'description', description),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    metaTag('property', 'og:type', 'website'),
    metaTag('property', 'og:title', title),
    metaTag('property', 'og:description', description),
    metaTag('property', 'og:url', url),
    ...(image ? [metaTag('property', 'og:image', image)] : []),
    metaTag('name', 'twitter:card', image ? 'summary_large_image' : 'summary'),
  ].join('\n    ')

export const withContent = (html: string, { meta, body }: PageContent) => {
  const head = meta
    ? REPLACED_HEAD.reduce((text, pattern) => text.replace(pattern, ''), html).replace('</head>', () => `  ${headTags(meta)}\n  </head>`)
    : html
  return head.replace(/<body([^>]*)>/, (open) => `${open}\n    <noscript>${body}</noscript>`)
}
