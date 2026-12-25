import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { createTestHarness, experimental_readRawConfig, type TestHarness } from 'wrangler'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL } from './constants'

const root = fileURLToPath(new URL('../..', import.meta.url))
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const ID = '11111111-1111-4111-8111-111111111111'

const posting = {
  id: ID,
  title: '프런트엔드 개발자',
  company: '푸시랩',
  location: '서울',
  description: 'React로 채용 화면을 만들어요.',
  requirements: ['TypeScript 3년'],
  employmentType: 'full_time',
  deadline: null,
  createdAt: '2026-11-01T00:00:00Z',
  status: 'OPEN',
  closedAt: null,
}

const routes: Record<string, unknown> = {
  [`postings/${ID}`]: posting,
  postings: [posting],
}

let apiUp = true
const elsewhere: string[] = []
const realFetch = globalThis.fetch

const fakeFetch: typeof fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) return realFetch(input, init)
  if (!url.href.startsWith(`${API_BASE_URL}/`)) {
    elsewhere.push(url.href)
    throw new Error('no network in this test')
  }
  if (!apiUp) throw new Error('the API is stopped')
  const path = url.href.slice(API_BASE_URL.length + 1).split('?')[0]!
  return path in routes ? Response.json({ data: routes[path] }) : new Response(null, { status: 404 })
}

let server: TestHarness
let origin: URL
let assets: string

beforeAll(async () => {
  execFileSync('npx', ['vite', 'build', '--ssr', 'src/app/render-first-view.tsx', '--outDir', 'dist-ssr', '--minify'], { cwd: root, env: { ...process.env, NODE_ENV: 'production' }, stdio: 'ignore' })
  assets = mkdtempSync(join(tmpdir(), 'fo-web-assets-'))
  cpSync(join(root, 'public'), assets, { recursive: true })
  cpSync(join(root, 'index.html'), join(assets, 'index.html'))
  mkdirSync(join(assets, 'assets'))
  writeFileSync(join(assets, 'assets', 'app-test.js'), 'export {}')
  vi.stubGlobal('fetch', fakeFetch)
  const { rawConfig } = experimental_readRawConfig({ config: join(root, 'wrangler.jsonc') })
  server = createTestHarness({ root, workers: [{ config: { ...rawConfig, assets: { ...rawConfig.assets, directory: assets } } }] })
  origin = (await server.listen()).url
}, 60_000)

afterAll(async () => {
  await server?.close()
  vi.unstubAllGlobals()
  rmSync(assets, { recursive: true, force: true })
})

type Answer = { status: number; headers: IncomingHttpHeaders; bytes: Buffer; text: string }

const ask = (path: string, { method = 'GET', headers = {} }: { method?: string; headers?: Record<string, string> } = {}) =>
  new Promise<Answer>((resolve, reject) => {
    httpRequest(new URL(path, origin), { method, headers }, (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => {
        const bytes = Buffer.concat(chunks)
        const plain = response.headers['content-encoding'] === 'gzip' && bytes.length ? gunzipSync(bytes) : bytes
        resolve({ status: response.statusCode!, headers: response.headers, bytes, text: plain.toString() })
      })
    })
      .on('error', reject)
      .end()
  })

const crawl = (path: string) => ask(path, { headers: { 'User-Agent': GOOGLEBOT } })

describe('the worker in the Workers runtime', () => {
  it('sends the title, description and security headers of a page', async () => {
    const page = await ask('/jobs')

    expect(page.status).toBe(200)
    expect(page.text).toContain('<title>채용 공고 · Push</title>')
    expect(page.text).toMatch(/<meta name="description" content="[^"]+"/)
    expect(page.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(page.headers['x-frame-options']).toBe('DENY')
    expect(page.headers['x-content-type-options']).toBe('nosniff')
    expect(page.headers['cache-control']).toContain('no-transform')
  })

  it('describes a posting and lists it for a crawler', async () => {
    const [detail, list] = await Promise.all([crawl(`/postings/${ID}`), crawl('/jobs')])

    expect(detail.text).toContain('<title>푸시랩 프런트엔드 개발자 · Push</title>')
    expect(detail.text).toContain('JobPosting')
    expect(list.text).toContain(`/postings/${ID}`)
  })

  it.each(['/postings/nothing', '/postings/00000000-0000-4000-8000-000000000000', '/no-such-page'])(
    'answers %s with a noindex 404',
    async (path) => {
      const page = await crawl(path)

      expect(page.status).toBe(404)
      expect(page.text).toContain('noindex')
    },
  )

  it('keeps an invite page out of search and out of caches', async () => {
    const page = await ask('/invite/abc')

    expect(page.headers['x-robots-tag']).toBe('noindex')
    expect(page.headers['cache-control']).toContain('no-store')
  })

  it('puts the legal text in the HTML', async () => {
    const page = await ask('/terms/1.3')

    expect(page.status).toBe(200)
    expect(page.text).toMatch(/<noscript><article><h1>[^<]+<\/h1><p>[^<]*1\.3/)
  })

  it('compresses only for a client that asks', async () => {
    const [plain, packed] = await Promise.all([ask('/terms/1.3'), ask('/terms/1.3', { headers: { 'Accept-Encoding': 'gzip' } })])

    expect(plain.headers['content-encoding']).toBeUndefined()
    expect(packed.headers['content-encoding']).toBe('gzip')
    expect(packed.bytes.length).toBeLessThan(plain.bytes.length)
    expect(packed.text).toBe(plain.text)
  })

  it('answers HEAD with the headers and no body', async () => {
    const page = await ask('/terms', { method: 'HEAD' })

    expect(page.status).toBe(200)
    expect(page.headers['content-type']).toContain('text/html')
    expect(page.bytes.length).toBe(0)
  })

  it('adds the postings to the sitemap', async () => {
    const sitemap = await ask('/sitemap.xml')

    expect(sitemap.status).toBe(200)
    expect(sitemap.text).toContain(`/postings/${ID}</loc>`)
  })

  it('serves a build file for a year and never caches a missing one', async () => {
    const [kept, missing] = await Promise.all([ask('/assets/app-test.js'), ask('/assets/gone.js')])

    expect(kept.headers['cache-control']).toContain('immutable')
    expect(missing.status).toBe(404)
    expect(missing.headers['cache-control']).toBe('no-store')
    expect(missing.bytes.length).toBe(0)
  })

  it('streams the first view of a posting to a browser', async () => {
    const page = await ask(`/postings/${ID}`, { headers: { 'Accept-Encoding': 'gzip' } })

    expect(page.headers['content-encoding']).toBe('gzip')
    expect(page.text).toContain('<template id="first-view">')
    expect(page.text).toContain(posting.title)
  })

  it('keeps serving pages when the API is stopped', async () => {
    await server.reset()
    origin = (await server.listen()).url
    apiUp = false

    const [detail, sitemap, unknown] = await Promise.all([crawl(`/postings/${ID}`), ask('/sitemap.xml'), ask('/terms/1.4')])

    expect(detail.status).toBe(200)
    expect(detail.text).not.toContain('JobPosting')
    expect(sitemap.status).toBe(200)
    expect(sitemap.text).not.toContain('/postings/')
    expect(unknown.status).toBe(503)
    expect(unknown.headers['retry-after']).toBeDefined()
    expect(elsewhere).toEqual([])
  })
})
