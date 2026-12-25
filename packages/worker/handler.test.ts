import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HERO_SHOT } from '../../src/pages/home/constants'
import PhoneShot from '../../src/pages/home/phone-shot'
import { HERO_SHOT_SIZES } from '../../src/pages/home/shot-sources'
import { REQUIREMENTS_MAX } from './constants'
import { createHandler, type Env } from './handler'
import { headersFor } from './security-headers'

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

const indexHtml = read('index.html')
const sitemapXml = read('public/sitemap.xml')

const handler = createHandler(read('public/_headers'))

const ORIGIN = 'https://push.devcyjoon.tech'
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const KAKAOTALK_PREVIEW = 'facebookexternalhit/1.1; kakaotalk-scrap/1.0'
const BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'

const assets = () => {
  const fetch = vi.fn(async (input: Request | string) => {
    const path = new URL(typeof input === 'string' ? input : input.url).pathname
    if (path === '/') return new Response(indexHtml, { headers: { 'Content-Type': 'text/html', ETag: '"shell"' } })
    if (path === '/sitemap.xml') return new Response(sitemapXml, { headers: { 'Content-Type': 'application/xml' } })
    return new Response('asset')
  })
  return { ASSETS: { fetch } } satisfies Env
}

const ID = '11111111-1111-4111-8111-111111111111'

const posting = {
  id: ID,
  title: '프런트엔드 개발자 <script>alert(1)</script>',
  company: '푸시랩',
  location: '서울',
  imageUrl: '/uploads/cover.png',
  description: '  React로 채용 화면을 만듭니다.\n\n주 4일 근무합니다.  ',
  requirements: ['TypeScript 3년'],
  employmentType: 'full_time',
  deadline: null,
  createdAt: '2026-11-01T00:00:00Z',
  status: 'OPEN',
  closedAt: null,
}

const api = (routes: Record<string, unknown>, status = 404) => {
  const fetch = vi.fn(async (input: string) => {
    const path = new URL(input).pathname.replace(/^\/api\/v1\//, '')
    return path in routes ? Response.json({ data: routes[path] }) : new Response(null, { status })
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const get = (path: string, agent = GOOGLEBOT, env: Env = assets()) =>
  handler.fetch(new Request(`https://preview.push.example${path}`, { headers: { 'User-Agent': agent } }), env)

const meta = (html: string, key: string) => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)" />`))?.[1]

const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0

beforeEach(() => {
  api({})
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('posting pages for crawlers and link previews', () => {
  it('uses the same title, description, canonical, image and JSON-LD as the app', async () => {
    api({ [`postings/${ID}`]: { ...posting, imageUrl: null } })
    const response = await get(`/postings/${ID}`)
    const html = await response.text()
    const title = '푸시랩 프런트엔드 개발자 &lt;script&gt;alert(1)&lt;/script&gt; · Push'
    const description = '푸시랩 · 서울. React로 채용 화면을 만듭니다. 주 4일 근무합니다.'

    expect(response.status).toBe(200)
    expect(html).toContain(`<title>${title}</title>`)
    expect(html).not.toContain('<script>alert(1)')
    expect(count(html, /<title>/g)).toBe(1)
    expect(meta(html, 'description')).toBe(description)
    expect(meta(html, 'og:title')).toBe(title)
    expect(meta(html, 'og:description')).toBe(description)
    expect(meta(html, 'twitter:title')).toBe(title)
    expect(meta(html, 'og:url')).toBe(`${ORIGIN}/postings/${ID}`)
    expect(meta(html, 'og:image')).toBe(`${ORIGIN}/share.png`)
    expect(meta(html, 'og:image:width')).toBe('1200')
    expect(meta(html, 'og:image:height')).toBe('630')
    expect(meta(html, 'twitter:card')).toBe('summary_large_image')
    expect(count(html, /property="og:image:width"/g)).toBe(1)
    expect(count(html, /name="twitter:card"/g)).toBe(1)
    expect(meta(html, 'og:site_name')).toBe('Push')
    expect(meta(html, 'robots')).toBeUndefined()
    expect(count(html, /property="og:title"/g)).toBe(1)
    expect(count(html, /rel="canonical"/g)).toBe(1)
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/postings/${ID}" />`)
    const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json" id="push-json-ld">([\s\S]*?)<\/script>/)?.[1] ?? '{}')
    expect(jsonLd).toMatchObject({ '@type': 'JobPosting', title: posting.title, hiringOrganization: { name: '푸시랩' } })
    expect(html).not.toMatch(/"title":"[^"]*<script>/)
  })

  it('puts the posting body in the only noscript block', async () => {
    api({ [`postings/${ID}`]: posting })
    const html = await (await get(`/postings/${ID}`)).text()

    expect(count(html, /<noscript>/g)).toBe(1)
    expect(html).toContain('<noscript><article><h1>프런트엔드 개발자 &lt;script&gt;')
    expect(html).toContain('<li>TypeScript 3년</li>')
    expect(html).not.toContain('JavaScript를 켜 주세요')
    expect(html).toContain('<div id="root"></div>')
  })

  it('serves KakaoTalk link previews the same posting meta', async () => {
    api({ [`postings/${ID}`]: posting })
    const html = await (await get(`/postings/${ID}`, KAKAOTALK_PREVIEW)).text()

    expect(meta(html, 'og:title')).toContain('푸시랩 프런트엔드 개발자')
  })

  it.each([
    ['KakaoTalk', KAKAOTALK_PREVIEW],
    ['Facebook', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'],
    ['X', 'Twitterbot/1.0'],
    ['Slack', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)'],
  ])('shows %s the posting picture, with no size it does not know', async (_, agent) => {
    api({ [`postings/${ID}`]: posting })
    const html = await (await get(`/postings/${ID}`, agent)).text()
    expect(meta(html, 'og:image')).toBe('https://push-be.youngjoon568.workers.dev/uploads/cover.png')
    expect(meta(html, 'twitter:card')).toBe('summary_large_image')
    expect(meta(html, 'og:image:width')).toBeUndefined()
  })

  it.each([
    ['a sample', { isSample: true }],
    ['no picture', { imageUrl: null }],
    ['a HEIC picture', { imageUrl: '/api/v1/uploads/images/0123.heic' }],
  ])('keeps the general picture for %s', async (_, change) => {
    api({ [`postings/${ID}`]: { ...posting, ...change } })
    const html = await (await get(`/postings/${ID}`, KAKAOTALK_PREVIEW)).text()
    expect(meta(html, 'og:image')).toBe('https://push.devcyjoon.tech/share.png')
    expect(meta(html, 'og:image:width')).toBe('1200')
  })

  it('marks a closed posting noindex without JSON-LD', async () => {
    api({ [`postings/${ID}`]: { ...posting, status: 'CLOSED', closedAt: '2026-11-20T00:00:00Z' } })
    const html = await (await get(`/postings/${ID}`)).text()

    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).not.toContain('application/ld+json')
  })

  it('keeps a sample posting out of search: noindex and no JSON-LD', async () => {
    api({ [`postings/${ID}`]: { ...posting, isSample: true } })
    const response = await get(`/postings/${ID}`)
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).not.toContain('application/ld+json')
  })

  it('keeps a posting marked as not a sample findable with its JSON-LD', async () => {
    api({ [`postings/${ID}`]: { ...posting, isSample: false } })
    const html = await (await get(`/postings/${ID}`)).text()

    expect(meta(html, 'robots')).toBeUndefined()
    expect(html).toContain('"@type":"JobPosting"')
  })

  it.each([GOOGLEBOT, KAKAOTALK_PREVIEW, BROWSER])('answers an id that is no UUID with 404 for %s without asking the API', async (agent) => {
    const backend = api({})
    const response = await get('/postings/nothing', agent)
    const html = await response.text()

    expect(backend).not.toHaveBeenCalled()
    expect(response.status).toBe(404)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).toContain('<title>공고를 찾을 수 없어요 · Push</title>')
  })

  it('keeps /jobs findable when only sample postings exist', async () => {
    api({ postings: [{ ...posting, isSample: true }] })
    const response = await get('/jobs')
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(meta(html, 'robots')).toBeUndefined()
    expect(html).not.toContain('application/ld+json')
  })

  it('points canonical at the public origin without a trailing slash', async () => {
    api({ [`postings/${ID}`]: posting })
    const html = await (await get(`/postings/${ID}/`)).text()

    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/postings/${ID}" />`)
  })

  it('answers a missing posting with 404, noindex and the app missing title', async () => {
    api({})
    const response = await get('/postings/00000000-0000-4000-8000-000000000000')
    const html = await response.text()

    expect(response.status).toBe(404)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).toContain('<title>공고를 찾을 수 없어요 · Push</title>')
  })

  it('serves the app shell with 200 when push-be fails for a moment', async () => {
    api({}, 503)
    const response = await get(`/postings/${ID}`)
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(meta(html, 'robots')).toBeUndefined()
    expect(html).toContain('<div id="root"></div>')
  })

  it('serves the app shell when push-be does not answer in time', async () => {
    vi.stubGlobal(
      'fetch',
      (_input: string, init: RequestInit) =>
        new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
    )
    const response = await get(`/postings/${ID}`)

    expect(response.status).toBe(200)
    expect(await response.text()).toContain('<div id="root"></div>')
  })
})

describe('other pages', () => {
  it('gives the landing page its own title, description, share image and canonical', async () => {
    const html = await (await get('/')).text()

    expect(html).toContain('<title>Push Bot — 취업 준비를 맡기는 AI 비서</title>')
    expect(meta(html, 'description')).toBe(
      '공고 분석부터 서류 수정, 지원 관리까지. 취업 준비를 맡기는 AI 비서 Push Bot을 iPhone에서 만나 보세요.',
    )
    expect(meta(html, 'og:title')).toBe('Push Bot — 취업 준비를 맡기는 AI 비서')
    expect(meta(html, 'og:image')).toBe(`${ORIGIN}/share.png`)
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/" />`)
  })

  it('preloads the hero screen on the home page only, with the same choice the page makes', async () => {
    api({ postings: [] })
    const home = await (await get('/', BROWSER)).text()
    const jobs = await (await get('/jobs', BROWSER)).text()
    const markup = renderToStaticMarkup(createElement(PhoneShot, { ...HERO_SHOT, sizes: HERO_SHOT_SIZES, eager: true }))
    const attribute = (text: string, name: string) => text.match(new RegExp(` ${name}="([^"]*)"`, 'i'))?.[1]
    const preload = home.match(/<link rel="preload"[^>]*>/)?.[0] ?? ''

    expect(attribute(preload, 'imagesrcset')).toBe(attribute(markup, 'srcset'))
    expect(attribute(preload, 'imagesizes')).toBe(attribute(markup, 'sizes'))
    expect(attribute(preload, 'fetchpriority')).toBe('high')
    expect(jobs).not.toContain('rel="preload"')
  })

  it('gives the jobs page its title, description, canonical and posting links', async () => {
    api({ postings: [posting, { ...posting, id: 'p2', title: '백엔드 개발자' }] })
    const html = await (await get('/jobs/')).text()

    expect(html).toContain('<title>채용 공고 · Push</title>')
    expect(meta(html, 'description')).toBe('개발자·디자이너·기획자 채용 공고를 직무, 경력, 지역별로 모아 봐요.')
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/jobs" />`)
    expect(html).toContain('<a href="/postings/p2">백엔드 개발자</a> 푸시랩 · 서울')
  })

  it.each(['/terms/1.1', '/privacy/1.1', '/terms/1.3', '/privacy/1.3', '/privacy-consent/1.3', '/marketing-consent/1.3'])(
    'keeps the older %s out of search, canonical to its own address',
    async (path) => {
      const response = await get(path, BROWSER)
      const html = await response.text()

      expect(response.status).toBe(200)
      expect(meta(html, 'robots')).toBe('noindex')
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${path}" />`)
    },
  )

  it.each([
    ['/terms/1.4', '/terms', '이용약관 · Push'],
    ['/privacy/1.4', '/privacy', '개인정보 처리방침 · Push'],
    ['/privacy-consent/1.4', '/privacy-consent', '개인정보 수집·이용 동의 · Push'],
    ['/marketing-consent/1.4', '/marketing-consent', '마케팅 정보 수신 동의 · Push'],
  ])('gives %s the title and canonical of %s', async (path, canonical, title) => {
    api({ legal: { version: '1.4', effectiveOn: '2027-02-20', previous: null } })
    const html = await (await get(path, BROWSER)).text()

    expect(html).toContain(`<title>${title}</title>`)
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${canonical}" />`)
    expect(meta(html, 'robots')).toBeUndefined()
  })

  it('keeps the current paid terms findable under the unversioned address', async () => {
    const html = await (await get('/paid-terms/1.3', BROWSER)).text()

    expect(meta(html, 'robots')).toBeUndefined()
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/paid-terms" />`)
  })

  it.each([
    { path: '/terms/1.1', title: '이용약관 · Push' },
    { path: '/privacy/1.1', title: '개인정보 처리방침 · Push' },
  ])('serves $path with 200 and its title, and no version that was never published', async ({ path, title }) => {
    const response = await get(path, BROWSER)
    expect(response.status).toBe(200)
    expect(await response.text()).toContain(`<title>${title}</title>`)
    expect((await get(path.replace('1.1', '9.9'), BROWSER)).status).toBe(404)
  })

  it('answers an unknown path with a real 404 and noindex for everyone', async () => {
    const backend = api({})
    const response = await get('/no-such-page', BROWSER)
    const html = await response.text()

    expect(backend).not.toHaveBeenCalled()
    expect(response.status).toBe(404)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).toContain('<div id="root"></div>')
  })

  it('answers a path deeper than any route with 404', async () => {
    api({})
    expect((await get('/postings/p1/edit')).status).toBe(404)
  })

  it('answers a broken percent-encoded path with 404 and noindex instead of an error', async () => {
    const response = await get('/profiles/%ZZ', BROWSER)

    expect(response.status).toBe(404)
    expect(meta(await response.text(), 'robots')).toBe('noindex')
  })

  it('serves paths the app opens with other letter case or trailing slashes, with the canonical URL', async () => {
    for (const path of ['/Jobs', '/jobs//']) {
      const response = await get(path, BROWSER)
      const html = await response.text()

      expect(response.status).toBe(200)
      expect(html).toContain('<title>채용 공고 · Push</title>')
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/jobs" />`)
    }
  })

  it('answers a missing build file with a bare 404 and no app shell', async () => {
    const env = assets()
    const response = await get('/assets/old-chunk.js', BROWSER, env)

    expect(response.status).toBe(404)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.text()).toBe('')
    expect(env.ASSETS.fetch).not.toHaveBeenCalled()
  })

  it('adds noindex to a private page that the static HTML would leave indexable', async () => {
    const response = await get('/settings', BROWSER)
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).toContain('<title>설정 · Push</title>')
  })
})

describe('HTML compression', () => {
  const ask = (path: string, init: RequestInit = {}) => handler.fetch(new Request(`https://preview.push.example${path}`, init), assets())
  const gunzip = (response: Response) => new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).text()

  it.each([
    ['/support', 200],
    ['/no-such-page', 404],
  ])('sends %s with gzip to a client that accepts it', async (path, status) => {
    const plain = await ask(path)
    const zipped = await ask(path, { headers: { 'Accept-Encoding': 'br, gzip' } })

    expect(plain.headers.get('Content-Encoding')).toBeNull()
    expect(zipped.status).toBe(status)
    expect(zipped.headers.get('Content-Encoding')).toBe('gzip')
    expect(zipped.headers.get('Vary')).toBe('User-Agent, Accept-Encoding')
    expect(zipped.headers.get('Cache-Control')).toContain('no-transform')
    expect(await gunzip(zipped)).toBe(await plain.text())
  })

  it('answers HEAD with the headers and no body', async () => {
    const head = await ask('/support', { method: 'HEAD', headers: { 'Accept-Encoding': 'gzip' } })

    expect(head.headers.get('Content-Encoding')).toBe('gzip')
    expect(await head.text()).toBe('')
  })

  it('sends plain HTML to a client that refuses gzip', async () => {
    const refused = await ask('/support', { headers: { 'Accept-Encoding': 'gzip;q=0, br' } })

    expect(refused.headers.get('Content-Encoding')).toBeNull()
    expect(await refused.text()).toContain('<div id="root"></div>')
  })

  it('sends plain HTML when Cloudflare added gzip for a client that sent no Accept-Encoding', async () => {
    const request = Object.assign(new Request('https://preview.push.example/support', { headers: { 'Accept-Encoding': 'br, gzip' } }), { cf: { clientAcceptEncoding: '' } })

    const response = await handler.fetch(request, assets())

    expect(response.headers.get('Content-Encoding')).toBeNull()
  })

  it('reads what the browser sent when Cloudflare replaced the header', async () => {
    const request = Object.assign(new Request('https://preview.push.example/support'), { cf: { clientAcceptEncoding: 'gzip, br' } })

    const response = await handler.fetch(request, assets())

    expect(response.headers.get('Content-Encoding')).toBe('gzip')
  })
})

describe('sitemap', () => {
  it('adds open posting URLs to the static sitemap', async () => {
    api({
      postings: [
        posting,
        { ...posting, id: 'closed', status: 'CLOSED', closedAt: '2026-11-20T00:00:00Z' },
        { ...posting, id: 'expired', deadline: '2020-01-01' },
        { ...posting, id: 'sample', isSample: true },
        { ...posting, id: 'real', isSample: false },
      ],
    })
    const response = await get('/sitemap.xml')
    const xml = await response.text()

    expect(response.headers.get('Content-Type')).toBe('application/xml; charset=utf-8')
    expect(xml).toContain(`<url><loc>${ORIGIN}/jobs</loc></url>`)
    expect(xml).toContain(`<url><loc>${ORIGIN}/support</loc></url>`)
    expect(xml).toContain(`<url><loc>${ORIGIN}/postings/${ID}</loc></url>`)
    expect(xml).toContain(`<url><loc>${ORIGIN}/postings/real</loc></url>`)
    expect(xml).not.toContain('/postings/sample')
    expect(xml).not.toContain('/postings/closed')
    expect(xml).not.toContain('/postings/expired')
    expect(xml.trim().endsWith('</urlset>')).toBe(true)
  })

  it('falls back to the static sitemap when push-be fails', async () => {
    api({}, 503)
    expect(await (await get('/sitemap.xml')).text()).toBe(sitemapXml)
  })
})

describe('home page without scripts', () => {
  const noscript = (html: string) => html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? ''

  it('says what Push and Push Bot are, with a feature, the calendar answer and the legal links', async () => {
    const html = await (await get('/', BROWSER)).text()
    const body = noscript(html)

    expect(count(html, /<noscript>/g)).toBe(1)
    expect(body).toContain('<h1>Push Bot</h1><p>Push는 채용 공고와 이력서를 한곳에서 보는 서비스예요. Push Bot은 Push의 iPhone 앱이고,')
    expect(body).toContain('<h2>채용 공고 분석</h2>')
    expect(body).toContain('<h3>Google 캘린더와 Google Drive는 왜 연결하나요</h3><p>내가 동의하고 연결하면')
    for (const path of ['/privacy', '/terms', '/support']) expect(body).toContain(`href="${path}"`)
    expect(body).toContain('support@push.devcyjoon.tech')
    expect(body).toContain('<p>Push는 JavaScript가 켜져 있어야 이용할 수 있어요.')
  })

  it.each(['/no-such-page', '/support', '/jobs', '/invite/abc'])('keeps that content off %s', async (path) => {
    api({ postings: [] })
    const html = await (await get(path, BROWSER)).text()

    expect(html).not.toContain('Google 캘린더와 Google Drive')
    expect(noscript(html)).toContain('JavaScript')
  })
})

describe('Google site verification', () => {
  it('keeps the ownership meta tag in the HTML of /', async () => {
    const html = await (await get('/', BROWSER)).text()

    expect(html).toContain('<meta name="google-site-verification" content="fNqfKFK6jl8O2VS2e_-_UDHnz_m5QNEdRmWlnVOJQNg" />')
    expect(count(html, /name="google-site-verification"/g)).toBe(1)
  })
})

describe('invite link page', () => {
  it('serves the same HTML for every code without a code in the URL tags and calls no API', async () => {
    const backend = api({})
    const first = await get('/invite/ABCD1234', BROWSER)
    const second = await get('/invite/other', BROWSER)
    const html = await first.text()

    expect(first.status).toBe(200)
    expect(html).toBe(await second.text())
    expect(html).toContain('<title>초대받았어요</title>')
    expect(meta(html, 'og:title')).toBe('초대받았어요')
    expect(meta(html, 'og:description')).toBe('Push Bot은 취업 준비를 맡기는 AI 비서예요.')
    expect(meta(html, 'og:image')).toBe(`${ORIGIN}/icon-512.png`)
    expect(meta(html, 'og:image:width')).toBe('512')
    expect(meta(html, 'og:image:height')).toBe('512')
    expect(meta(html, 'twitter:card')).toBe('summary')
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).not.toContain('ABCD1234')
    expect(html).not.toMatch(/rel="canonical"[^>]*invite/)
    expect(html).not.toMatch(/property="og:url"[^>]*invite/)
    expect(backend).not.toHaveBeenCalled()
  })

  it('sets the privacy headers on the invite HTML', async () => {
    const response = await get('/invite/ABCD1234', BROWSER)

    expect(response.headers.get('Referrer-Policy')).toBe('no-referrer')
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(response.headers.get('Cache-Control')).toBe('no-store, no-transform')
  })

  it('answers /invite, an empty code and a malformed code with the same page', async () => {
    const reference = await (await get('/invite/ABCD1234', BROWSER)).text()

    for (const path of ['/invite', '/invite/', '/invite/%3Cscript%3E']) {
      const response = await get(path, BROWSER)
      expect(response.status).toBe(200)
      expect(await response.text()).toBe(reference)
    }
  })

  it('leaves the company member invite page on its own route', async () => {
    const response = await get('/invites/token123', BROWSER)
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(html).toContain('<title>초대 수락 · Push</title>')
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/invites/token123" />`)
  })
})

describe('HTML is not rewritten on the way', () => {
  const PAGE_CACHE = 'public, max-age=0, must-revalidate, no-transform'
  const staticRules = (path: string) => headersFor(read('public/_headers'), path)

  it.each([
    ['/', 200],
    ['/support', 200],
    ['/no-such-page', 404],
    ['/postings/nothing', 404],
  ])('sends the worker HTML of %s with no-transform and status %i', async (path, status) => {
    const response = await get(path, BROWSER)

    expect(response.status).toBe(status)
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE)
  })

  it('leaves the sitemap alone', async () => {
    api({ postings: [] })
    const response = await get('/sitemap.xml')

    expect(response.headers.get('Cache-Control') ?? '').not.toContain('no-transform')
  })

  it('tells the static /index.html the same', () => {
    expect(staticRules('/index.html')).toEqual([['Cache-Control', PAGE_CACHE]])
  })

  it('lets pictures be reused for a day without pinning them', () => {
    expect(staticRules('/images/*')).toEqual([['Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800']])
  })

  it('runs the worker for the home page so it gets its own meta', () => {
    expect(read('wrangler.jsonc')).toMatch(/"run_worker_first": \[\s*"\/",/)
  })

  it('keeps build files cacheable and transformable', () => {
    expect(staticRules('/assets/*')).toEqual([['Cache-Control', 'public, max-age=31536000, immutable']])
    expect(staticRules('/*').map(([name]) => name)).not.toContain('Cache-Control')
  })
})

describe('apple-app-site-association', () => {
  const body =
    '{"applinks":{"details":[{"appIDs":["ZM52Z63VNJ.app.push.bot"],"components":[{"\/":"/invite/*"}]}]}}'

  it('serves the exact JSON on GET and HEAD without a redirect', async () => {
    for (const method of ['GET', 'HEAD']) {
      const response = await handler.fetch(
        new Request(`https://preview.push.example/.well-known/apple-app-site-association`, { method }),
        assets(),
      )

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('application/json')
      expect(response.headers.get('Location')).toBeNull()
      expect(await response.text()).toBe(method === 'GET' ? body : '')
    }
  })
})

describe('people in a browser or the app WebView', () => {
  it('get the posting shell without waiting for push-be', async () => {
    const backend = api({ [`postings/${ID}`]: posting })
    const response = await get(`/postings/${ID}`, BROWSER)
    const html = await response.text()

    expect(backend).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(html).toContain('<div id="root"></div>')
    expect(response.headers.get('Vary')).toBe('User-Agent, Accept-Encoding')
  })

  it('keep the security headers and lose the shell ETag', async () => {
    const response = await get(`/postings/${ID}`, BROWSER)

    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(response.headers.get('ETag')).toBeNull()
  })

  it('get a bodyless 404 for HEAD on an unknown path', async () => {
    const response = await handler.fetch(new Request('https://push.example/nope', { method: 'HEAD' }), assets())

    expect(response.status).toBe(404)
    expect(await response.text()).toBe('')
  })

  it('send other methods straight to the static assets', async () => {
    const env = assets()
    const response = await handler.fetch(new Request('https://push.example/postings/p1', { method: 'POST' }), env)

    expect(await response.text()).toBe('asset')
  })

  it('keeps the first requirements when a posting lists more than the cap', async () => {
    const requirements = Array.from({ length: REQUIREMENTS_MAX + 5 }, (_, index) => `조건${index}`)
    api({ [`postings/${ID}`]: { ...posting, requirements } })
    const html = await (await get(`/postings/${ID}`)).text()

    expect(html).toContain(`<li>조건${REQUIREMENTS_MAX - 1}</li>`)
    expect(html).not.toContain(`<li>조건${REQUIREMENTS_MAX}</li>`)
  })
})
