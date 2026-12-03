import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHandler, type Env } from './handler'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

const indexHtml = read('index.html')

const handler = createHandler(read('public/_headers'))

const env: Env = {
  ASSETS: { fetch: async () => new Response(indexHtml, { headers: { 'Content-Type': 'text/html', ETag: '"shell"' } }) },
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

const api = (routes: Record<string, unknown>) =>
  vi.stubGlobal('fetch', async (input: string) => {
    const path = new URL(input).pathname.replace(/^\/api\/v1\//, '')
    return path in routes ? Response.json({ data: routes[path] }) : new Response(null, { status: 404 })
  })

const get = (path: string) => handler.fetch(new Request(`https://push.example${path}`), env)

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('public page worker', () => {
  it('serves a posting page with its title, description, Open Graph tags and body', async () => {
    api({ 'postings/p1': posting })
    const response = await get('/postings/p1')
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(html).toContain('<title>프런트엔드 개발자 &lt;script&gt;alert(1)&lt;/script&gt; - 푸시랩 | Push</title>')
    expect(html).not.toContain('<script>alert(1)')
    expect(html).not.toContain('<title>Push</title>')
    expect(html).toContain('<meta name="description" content="React로 채용 화면을 만듭니다. 주 4일 근무합니다." />')
    expect(html).toContain('<meta property="og:title" content="프런트엔드 개발자 &lt;script&gt;alert(1)&lt;/script&gt; - 푸시랩 | Push" />')
    expect(html).toContain('<meta property="og:description" content="React로 채용 화면을 만듭니다. 주 4일 근무합니다." />')
    expect(html).toContain('<meta property="og:url" content="https://push.example/postings/p1" />')
    expect(html).toContain('<meta property="og:image" content="https://push-be.youngjoon568.workers.dev/uploads/cover.png" />')
    expect(html).toContain('<link rel="canonical" href="https://push.example/postings/p1" />')
    expect(html).toContain('<noscript><article><h1>프런트엔드 개발자 &lt;script&gt;')
    expect(html).toContain('<li>TypeScript 3년</li>')
    expect(html).toContain('<div id="root"></div>')
  })

  it('keeps the security headers and drops the shell ETag', async () => {
    api({ 'postings/p1': posting })
    const response = await get('/postings/p1')

    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(response.headers.get('ETag')).toBeNull()
  })

  it('serves the plain app shell when the posting cannot be read', async () => {
    api({})
    const html = await (await get('/postings/missing')).text()

    expect(html).toBe(indexHtml)
  })

  it('lists posting links on the jobs page for crawlers without JavaScript', async () => {
    api({ postings: [posting, { ...posting, id: 'p2', title: '백엔드 개발자' }] })
    const html = await (await get('/jobs')).text()

    expect(html).toContain('<a href="/postings/p2">백엔드 개발자</a> 푸시랩 · 서울')
    expect(html).toContain('<title>Push</title>')
  })

  it('replaces the site-wide head tags instead of repeating them', async () => {
    api({ 'postings/p1': posting })
    const siteHead = '<meta name="description" content="Push" />\n    <meta property="og:title" content="Push" />\n    <link rel="canonical" href="/" />\n  </head>'
    const shell = indexHtml.replace('</head>', siteHead)
    const response = await handler.fetch(new Request('https://push.example/postings/p1'), {
      ASSETS: { fetch: async () => new Response(shell) },
    })
    const html = await response.text()

    expect(html.match(/name="description"/g)).toHaveLength(1)
    expect(html.match(/property="og:title"/g)).toHaveLength(1)
    expect(html.match(/rel="canonical"/g)).toHaveLength(1)
    expect(html.match(/<title>/g)).toHaveLength(1)
  })

  it('cuts a long description for link previews', async () => {
    api({ 'postings/p1': { ...posting, description: '가'.repeat(400) } })
    const html = await (await get('/postings/p1')).text()

    expect(html).toContain(`<meta name="description" content="${'가'.repeat(149)}…" />`)
  })
})
