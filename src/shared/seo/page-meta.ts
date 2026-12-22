import {
  DEFAULT_DESCRIPTION,
  JSON_LD_ID,
  SHARE_IMAGE_PATH,
  SITE_NAME,
  SITE_ORIGIN,
  TITLE_SEPARATOR,
} from './constants'
import { jsonLdText } from './json-ld'

export type PageMeta = {
  title?: string
  absoluteTitle?: boolean
  description?: string
  image?: string
  imageWidth?: number
  imageHeight?: number
  path?: string
  noindex?: boolean
  jsonLd?: Record<string, unknown>
}

const upsert = (doc: Document, selector: string, create: () => HTMLElement) => {
  const found = doc.head.querySelector<HTMLElement>(selector)
  if (found) return found
  const element = create()
  doc.head.appendChild(element)
  return element
}

const setMeta = (doc: Document, attribute: 'name' | 'property', key: string, content: string) => {
  const element = upsert(doc, `meta[${attribute}="${key}"]`, () => {
    const meta = doc.createElement('meta')
    meta.setAttribute(attribute, key)
    return meta
  })
  element.setAttribute('content', content)
}

const setLink = (doc: Document, rel: string, href: string) => {
  const element = upsert(doc, `link[rel="${rel}"]`, () => {
    const link = doc.createElement('link')
    link.setAttribute('rel', rel)
    return link
  })
  element.setAttribute('href', href)
}

export const pageTitle = (title?: string, absolute = false) =>
  title && absolute ? title : title ? `${title}${TITLE_SEPARATOR}${SITE_NAME}` : SITE_NAME

export const applyPageMeta = (doc: Document, meta: PageMeta) => {
  const title = pageTitle(meta.title, meta.absoluteTitle)
  const description = meta.description ?? DEFAULT_DESCRIPTION
  const url = `${SITE_ORIGIN}${meta.path ?? '/'}`
  doc.title = title
  setMeta(doc, 'name', 'description', description)
  setMeta(doc, 'property', 'og:title', title)
  setMeta(doc, 'property', 'og:description', description)
  setMeta(doc, 'property', 'og:url', url)
  setMeta(doc, 'property', 'og:image', `${SITE_ORIGIN}${meta.image ?? SHARE_IMAGE_PATH}`)
  if (meta.imageWidth && meta.imageHeight) {
    setMeta(doc, 'property', 'og:image:width', String(meta.imageWidth))
    setMeta(doc, 'property', 'og:image:height', String(meta.imageHeight))
  } else {
    doc.head.querySelector('meta[property="og:image:width"]')?.remove()
    doc.head.querySelector('meta[property="og:image:height"]')?.remove()
  }
  setMeta(doc, 'name', 'twitter:title', title)
  setMeta(doc, 'name', 'twitter:description', description)
  setLink(doc, 'canonical', url)
  if (meta.noindex) setMeta(doc, 'name', 'robots', 'noindex')
  else doc.head.querySelector('meta[name="robots"]')?.remove()
  doc.getElementById(JSON_LD_ID)?.remove()
  if (!meta.jsonLd) return
  const script = doc.createElement('script')
  script.id = JSON_LD_ID
  script.type = 'application/ld+json'
  script.textContent = jsonLdText(meta.jsonLd)
  doc.head.appendChild(script)
}
