import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHandler, type Env } from './handler'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

const indexHtml = read('index.html')

const handler = createHandler(read('public/_headers'))

const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const KAKAOTALK_PREVIEW = 'facebookexternalhit/1.1; kakaotalk-scrap/1.0'
const BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'

const assets = (shell = indexHtml) => {
  const fetch = vi.fn(async (input: Request | string) =>
    typeof input === 'string' ? new Response(shell, { headers: { 'Content-Type': 'text/html', ETag: '"shell"' } }) : new Response('asset'),
  )
  return { ASSETS: { fetch } } satisfies Env
}

const posting = {
  id: 'p1',
  title: '프런트엔드 개발자 <script>alert(1)</script>',
  company: '푸시랩',
  location: '서울',
  imageUrl: '/uploads/cover.png',
  description: '  React로 채용 화면을 만듭니다.\n\n주 4일 근무합니다.  ',
  requirements: ['TypeScript 3년'],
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

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('public page worker for crawlers and link previews', () => {
  it('serves a posting page with its title, description, Open Graph tags and body', async () => {
    api({ 'postings/p1': posting })
    const response = await get('/postings/p1')
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(html).toContain('<title>프런트엔드 개발자 &lt;script&gt;alert(1)&lt;/script&gt; - 푸시랩 | Push</title>')
    expect(html).not.toContain('<script>alert(1)')
    expect(html.match(/<title>/g)).toHaveLength(1)
    expect(meta(html, 'description')).toBe('React로 채용 화면을 만듭니다. 주 4일 근무합니다.')
    expect(meta(html, 'og:title')).toBe('프런트엔드 개발자 &lt;script&gt;alert(1)&lt;/script&gt; - 푸시랩 | Push')
    expect(meta(html, 'og:description')).toBe('React로 채용 화면을 만듭니다. 주 4일 근무합니다.')
    expect(meta(html, 'og:url')).toBe('https://push-fo-web.youngjoon568.workers.dev/postings/p1')
    expect(meta(html, 'og:image')).toBe('https://push-be.youngjoon568.workers.dev/uploads/cover.png')
    expect(meta(html, 'robots')).toBeUndefined()
    expect(html).toContain('<noscript><article><h1>프런트엔드 개발자 &lt;script&gt;')
    expect(html).toContain('<li>TypeScript 3년</li>')
    expect(html).toContain('<div id="root"></div>')
  })

  it('serves link preview bots such as KakaoTalk the same posting meta', async () => {
    api({ 'postings/p1': posting })
    const html = await (await get('/postings/p1', KAKAOTALK_PREVIEW)).text()

    expect(meta(html, 'og:title')).toContain('푸시랩')
  })

  it('points canonical at the public origin without a trailing slash', async () => {
    api({ 'postings/p1': posting })
    const html = await (await get('/postings/p1/')).text()

    expect(html).toContain('<link rel="canonical" href="https://push-fo-web.youngjoon568.workers.dev/postings/p1" />')
  })

  it('answers a missing posting with 404 and noindex', async () => {
    api({})
    const response = await get('/postings/deleted')
    const html = await response.text()

    expect(response.status).toBe(404)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(html).toContain('<div id="root"></div>')
  })

  it('serves the plain app shell with 200 when push-be fails for a moment', async () => {
    api({}, 503)
    const response = await get('/postings/p1')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe(indexHtml)
  })

  it('serves the plain app shell when push-be does not answer in time', async () => {
    vi.stubGlobal(
      'fetch',
      (_input: string, init: RequestInit) =>
        new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
    )
    const response = await get('/postings/p1')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe(indexHtml)
  })

  it('drops a posting image that is not an http URL', async () => {
    api({ 'postings/p1': { ...posting, imageUrl: 'javascript:alert(1)' } })
    const html = await (await get('/postings/p1')).text()

    expect(meta(html, 'og:image')).toBeUndefined()
    expect(html).not.toContain('javascript:')
  })

  it('keeps the site-wide head tags it does not rewrite and replaces the ones it does', async () => {
    api({ 'postings/p1': { ...posting, imageUrl: null } })
    const siteHead = [
      '<meta name="description" content="Push" />',
      '<meta property="og:site_name" content="Push" />',
      '<meta property="og:title" content="Push" />',
      '<meta property="og:image" content="https://push.example/icon-512.png" />',
      '<link rel="canonical" href="/" />',
      '</head>',
    ].join('\n    ')
    const html = await (await get('/postings/p1', GOOGLEBOT, assets(indexHtml.replace('</head>', siteHead)))).text()

    expect(html.match(/name="description"/g)).toHaveLength(1)
    expect(html.match(/property="og:title"/g)).toHaveLength(1)
    expect(html.match(/rel="canonical"/g)).toHaveLength(1)
    expect(meta(html, 'og:site_name')).toBe('Push')
    expect(meta(html, 'og:image')).toBe('https://push.example/icon-512.png')
  })

  it('gives the jobs page its title, description, canonical and posting links', async () => {
    api({ postings: [posting, { ...posting, id: 'p2', title: '백엔드 개발자' }] })
    const html = await (await get('/jobs/')).text()

    expect(html).toContain('<title>채용 공고 · Push</title>')
    expect(meta(html, 'description')).toBe('개발자·디자이너·기획자 채용 공고를 직무, 경력, 지역별로 모아 봐요.')
    expect(html).toContain('<link rel="canonical" href="https://push-fo-web.youngjoon568.workers.dev/jobs" />')
    expect(html).toContain('<a href="/postings/p2">백엔드 개발자</a> 푸시랩 · 서울')
  })

  it('cuts a long description for link previews', async () => {
    api({ 'postings/p1': { ...posting, description: '가'.repeat(400) } })
    const html = await (await get('/postings/p1')).text()

    expect(meta(html, 'description')).toBe(`${'가'.repeat(149)}…`)
  })
})

describe('public page worker for people', () => {
  it('serves browsers and the app WebView the shell without waiting for push-be', async () => {
    const backend = api({ 'postings/p1': posting })
    const response = await get('/postings/p1', BROWSER)

    expect(backend).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(indexHtml)
    expect(response.headers.get('Vary')).toBe('User-Agent')
  })

  it('keeps the security headers and drops the shell ETag', async () => {
    const response = await get('/postings/p1', BROWSER)

    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(response.headers.get('ETag')).toBeNull()
  })

  it('passes other methods straight to the static assets', async () => {
    const env = assets()
    const response = await handler.fetch(new Request('https://push.example/postings/p1', { method: 'HEAD' }), env)

    expect(await response.text()).toBe('asset')
    expect(env.ASSETS.fetch).toHaveBeenCalledWith(expect.any(Request))
  })

  it('serves nested posting paths as the shell without asking push-be', async () => {
    const backend = api({})
    const response = await get('/postings/p1/edit')

    expect(backend).not.toHaveBeenCalled()
    expect(await response.text()).toBe(indexHtml)
  })
})
