import { expect, test, type APIRequestContext } from '@playwright/test'
import { CRAWLER_AGENT, LEGAL_PATHS, MAIN_URL, OWN_WALK_PATHS, RELEASED, SAMPLE_PATH, SAMPLE_PREFIX, SECURITY_HEADERS, WALK_PATHS, WIDTHS, sideUrl } from './constants'

const PERSONAL = sideUrl('personal')
const COMPANY = sideUrl('company')

const START_PAGES = [`${PERSONAL}/`, `${PERSONAL}/jobs`, `${PERSONAL}/login`, `${COMPANY}/`, `${COMPANY}/login`, `${COMPANY}/signup`]

const WALKED = (RELEASED.length ? RELEASED : (['personal', 'company'] as const))
  .flatMap((side) => [...WALK_PATHS, ...OWN_WALK_PATHS[side]].map((path) => `${sideUrl(side)}${path}`))
  .filter((url) => !START_PAGES.includes(url))

const MOVED = [
  ...[PERSONAL, COMPANY].flatMap((host) => [...LEGAL_PATHS, '/support', '/invite'].map((path) => [`${host}${path}`, `${MAIN_URL}${path}`])),
  [`${PERSONAL}/employer/postings`, `${COMPANY}/employer/postings`],
  [`${COMPANY}/me?tab=documents`, `${PERSONAL}/me?tab=documents`],
]

const get = async (request: APIRequestContext, url: string, userAgent?: string) => {
  const response = await request.get(url, { maxRedirects: 0, headers: userAgent ? { 'User-Agent': userAgent } : {} })
  return { status: response.status(), headers: response.headers(), body: await response.text() }
}

const originsOfScripts = (html: string, url: string) => [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => new URL(match[1]!, url).origin)

for (const url of START_PAGES) {
  test(`${url} answers with its headers`, async ({ request }) => {
    const { status, headers, body } = await get(request, url)
    expect(status, `status ${status}`).toBe(200)
    expect(headers['cache-control'], 'Cache-Control has no no-transform').toContain('no-transform')
    expect(originsOfScripts(body, url).filter((origin) => origin !== new URL(url).origin), 'foreign script').toEqual([])
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headers[name] ?? '', `header ${name} is missing or wrong`).toMatch(value)
    }
  })

}

for (const url of [...START_PAGES, ...WALKED]) {
  const start = START_PAGES.includes(url)
  for (const width of WIDTHS) {
    test(`${url} at ${width}px renders cleanly`, async ({ page }) => {
      const origin = new URL(url).origin
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => void (start && message.type() === 'error' && errors.push(message.text())))
      page.on('response', (response) => {
        const asset = response.url().startsWith(`${origin}/assets/`)
        if (response.status() >= 500 || (asset && response.status() >= 400)) errors.push(`${response.status()} ${response.url()}`)
      })
      await page.route('**/*', (route) => (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort()))
      await page.setViewportSize({ width, height: 844 })
      await page.goto(url, { waitUntil: 'networkidle' })
      if (start) await expect(page.locator('h1'), 'not exactly one h1').toHaveCount(1)
      await expect(page.locator('body'), 'the page is empty').toHaveText(/\S[\s\S]{19}/)
      expect(new URL(page.url()).origin, `left to ${page.url()}`).toBe(origin)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(over, `scrolls sideways by ${over}px`).toBeLessThanOrEqual(0)
      expect(errors, `errors: ${errors[0]?.slice(0, 160)}`).toEqual([])
    })
  }
}

for (const [from, to] of MOVED) {
  test(`${from} is sent on`, async ({ request }) => {
    const { status, headers } = await get(request, from!)
    expect(status, `status ${status}`).toBe(302)
    expect(headers.location).toBe(to)
  })
}

test('a sample posting gives a crawler no job data', async ({ request }) => {
  const { body } = await get(request, `${PERSONAL}${SAMPLE_PATH}`, CRAWLER_AGENT)
  expect(body, 'no noindex').toContain('noindex')
  expect(body, 'has JobPosting data').not.toContain('JobPosting')
})

test('each host names itself in robots.txt and lists only its own pages', async ({ request }) => {
  for (const host of [PERSONAL, COMPANY]) {
    expect((await get(request, `${host}/robots.txt`)).body).toContain(`Sitemap: ${host}/sitemap.xml`)
  }
  const personal = (await get(request, `${PERSONAL}/sitemap.xml`)).body
  expect(personal, 'no job list').toContain(`<loc>${PERSONAL}/jobs</loc>`)
  expect(personal, 'lists a sample posting').not.toContain(SAMPLE_PREFIX)
  expect((await get(request, `${COMPANY}/sitemap.xml`)).body).not.toContain('<loc>')
})
