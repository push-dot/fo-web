import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SITE_ORIGIN } from '../shared/seo'

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8')
const exists = (path: string) => existsSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)))

describe('index.html head', () => {
  const html = read('index.html')

  it('declares description, share cards, favicon, touch icon and manifest', () => {
    for (const tag of ['name="description"', 'property="og:title"', 'property="og:image"', 'name="twitter:card"', 'rel="icon"', 'rel="apple-touch-icon"', 'rel="manifest"']) {
      expect(html).toContain(tag)
    }
  })

  it('points every icon at a file in public/', () => {
    for (const [, href] of html.matchAll(/rel="(?:icon|apple-touch-icon|manifest)"[^>]*href="\/([^"]+)"/g)) expect(exists(`public/${href}`)).toBe(true)
  })

  it('serves the share image from the site origin', () => {
    expect(html).toContain(`content="${SITE_ORIGIN}/share.png"`)
    expect(exists('public/share.png')).toBe(true)
  })

  it('tells people without JavaScript why the page is empty', () => {
    expect(html).toMatch(/<noscript>[^<]+<\/noscript>/)
  })
})

describe('web app manifest', () => {
  it('lists icons that exist', () => {
    const { icons } = JSON.parse(read('public/manifest.webmanifest')) as { icons: { src: string }[] }
    expect(icons.length).toBeGreaterThan(0)
    for (const { src } of icons) expect(exists(`public${src}`)).toBe(true)
  })
})

describe('robots.txt and sitemap.xml', () => {
  it('robots.txt lets crawlers read every page, so noindex tags are seen, and names the sitemap', () => {
    const robots = read('public/robots.txt')
    expect(robots).not.toContain('Disallow')
    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`)
    expect(robots).not.toMatch(/Disallow: \/$/m)
  })

  it('sitemap.xml lists only public routes on the site origin', () => {
    const urls = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc)
    expect(urls).toContain(`${SITE_ORIGIN}/`)
    expect(urls).toContain(`${SITE_ORIGIN}/jobs`)
    for (const url of urls) {
      expect(url!.startsWith(SITE_ORIGIN)).toBe(true)
      expect(url).not.toMatch(/\/(employer|me|hub|settings|login)/)
    }
  })
})
