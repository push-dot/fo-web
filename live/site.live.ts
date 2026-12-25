import { expect, test, type APIRequestContext } from '@playwright/test'
import {
  BASE_URL,
  CRAWLER_AGENT,
  HOME_NAMES,
  LEGAL_PATHS,
  LEGAL_TEXT_MIN,
  PUBLIC_PATHS,
  SAMPLE_PATH,
  SAMPLE_PREFIX,
  SECURITY_HEADERS,
  WIDTHS,
} from './constants'

const get = async (request: APIRequestContext, path: string, userAgent?: string) => {
  const response = await request.get(path, { maxRedirects: 0, headers: userAgent ? { 'User-Agent': userAgent } : {} })
  return { status: response.status(), headers: response.headers(), body: await response.text() }
}

const withoutScripts = (html: string) => /<noscript>([\s\S]*?<h1>[\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? ''

const foreignScripts = (html: string) =>
  [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)]
    .map((match) => new URL(match[1]!, BASE_URL))
    .filter((url) => url.origin !== new URL(BASE_URL).origin)
    .map((url) => url.href)

for (const path of PUBLIC_PATHS) {
  test(`${path} answers with its headers`, async ({ request }) => {
    const { status, headers, body } = await get(request, path)
    expect(status, `status ${status}`).toBe(200)
    expect(headers['cache-control'], 'Cache-Control has no no-transform').toContain('no-transform')
    expect(foreignScripts(body), `foreign script ${foreignScripts(body)[0]}`).toEqual([])
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headers[name] ?? '', `header ${name} is missing or wrong`).toMatch(value)
    }
  })

  for (const width of WIDTHS) {
    test(`${path} at ${width}px renders cleanly`, async ({ page }) => {
      const errors: string[] = []
      const foreign: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => void (message.type() === 'error' && errors.push(message.text())))
      page.on('request', (sent) => {
        if (sent.resourceType() === 'script' && new URL(sent.url()).origin !== new URL(BASE_URL).origin) foreign.push(sent.url())
      })
      await page.route('**/*', (route) => (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort()))
      await page.setViewportSize({ width, height: 844 })
      await page.goto(path, { waitUntil: 'networkidle' })
      await expect(page.locator('h1'), 'not exactly one h1').toHaveCount(1)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(over, `scrolls sideways by ${over}px`).toBeLessThanOrEqual(0)
      expect(errors, `console: ${errors[0]?.slice(0, 160)}`).toEqual([])
      expect(foreign, `foreign script ${foreign[0]}`).toEqual([])
    })
  }
}

for (const path of LEGAL_PATHS) {
  test(`${path} has its text without scripts`, async ({ request }) => {
    const { status, body } = await get(request, path)
    expect(status, `status ${status}`).toBe(200)
    const text = withoutScripts(body)
    const version = path.split('/')[2]
    const label = /<h1>[^<]+<\/h1><p>([^<]+)<\/p>/.exec(text)?.[1] ?? ''
    expect(label, 'no title and date line in the HTML').not.toBe('')
    if (version) expect(label, `date line does not say version ${version}`).toContain(version)
    expect(text.replace(/<[^>]+>/g, ' ').length, 'legal text is too short').toBeGreaterThan(LEGAL_TEXT_MIN)
  })
}

test('/ names the service without scripts', async ({ request }) => {
  const { body } = await get(request, '/')
  const text = withoutScripts(body)
  for (const name of HOME_NAMES) expect(text, `no "${name}" in the HTML`).toContain(name)
  expect(text, 'no privacy link in the HTML').toContain('href="/privacy"')
  expect(body, 'no google-site-verification tag').toContain('name="google-site-verification"')
})

test('/postings/nothing is a noindex 404', async ({ request }) => {
  const { status, body } = await get(request, '/postings/nothing')
  expect(status, `status ${status}`).toBe(404)
  expect(body, 'no noindex').toContain('noindex')
})

test(`${SAMPLE_PATH} gives a crawler no job data`, async ({ request }) => {
  const { body } = await get(request, SAMPLE_PATH, CRAWLER_AGENT)
  expect(body, 'no noindex').toContain('noindex')
  expect(body, 'has JobPosting data').not.toContain('JobPosting')
})

test('/sitemap.xml lists no sample', async ({ request }) => {
  const { status, body } = await get(request, '/sitemap.xml')
  expect(status, `status ${status}`).toBe(200)
  expect(body, 'no addresses').toContain('<loc>')
  expect(body, 'lists a sample posting').not.toContain(SAMPLE_PREFIX)
})
