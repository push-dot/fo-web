import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { afterEach, describe, expect, it, vi } from 'vitest'
import renderFirstView from '../../src/app/render-first-view'
import { API_TIMEOUT_MS } from './constants'
import { createHandler, type Env } from './handler'

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

const handler = createHandler(read('public/_headers'), renderFirstView)

const ORIGIN = 'https://push.devcyjoon.tech'
const ID = '11111111-1111-4111-8111-111111111111'

const posting = {
  id: ID,
  title: '개발자 </script></template><img src=x onerror=alert(1)>',
  company: '푸시랩',
  location: '서울',
  imageUrl: null,
  description: '<script>alert(2)</script>',
  requirements: ['TypeScript'],
  preferred: [],
  employmentType: 'full_time',
  careerMin: 1,
  careerMax: 3,
  deadline: null,
  createdAt: '2026-11-01T00:00:00Z',
  status: 'OPEN',
  closedAt: null,
}

const env: Env = { ASSETS: { fetch: async () => new Response(read('index.html'), { headers: { 'Content-Type': 'text/html' } }) } }

const api = (data: unknown, status = 200) => {
  const fetch = vi.fn(async (..._: unknown[]) => (status === 200 ? Response.json({ data }) : new Response(null, { status })))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const get = async (path: string, headers: Record<string, string> = {}) => {
  const response = await handler.fetch(new Request(`${ORIGIN}${path}`, { headers }), env)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const html = new TextDecoder().decode(response.headers.get('Content-Encoding') === 'gzip' ? gunzipSync(bytes) : bytes)
  return { response, html }
}

afterEach(() => vi.unstubAllGlobals())

describe('the first view in the HTML', () => {
  it('sends the home page signed out, inert until the boot script shows it', async () => {
    const { html } = await get('/')
    expect(html).toContain('<template id="first-view"><div id="first">')
    expect(html).toContain('<script src="/first-view.js"></script>')
    expect(html.indexOf('first-view')).toBeLessThan(html.indexOf('<div id="root">'))
  })

  it('holds the pictures below the fold', async () => {
    const { html } = await get('/')
    const lazy = [...html.matchAll(/<img\b[^>]*loading="lazy"[^>]*>/g)].map(([tag]) => tag)
    expect(lazy.length).toBeGreaterThan(0)
    for (const tag of lazy) expect(tag).not.toMatch(/ src(set)?=/i)
  })

  it('adds no script that the security policy would refuse', async () => {
    const { html } = await get('/')
    const shell = read('index.html')
    const added = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/g)]
      .map(([tag]) => tag)
      .filter((tag) => !shell.includes(tag) && !/type="application\/(ld\+)?json"/.test(tag))
    expect(added).toEqual([])
  })

  it('streams a posting with its text escaped, the same headers and nothing of the visitor', async () => {
    const fetch = api(posting)
    const { response, html } = await get(`/postings/${ID}`, { Cookie: 'who=me', Authorization: 'Bearer secret', 'Accept-Encoding': 'gzip' })
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Encoding')).toBe('gzip')
    expect(response.headers.get('Cache-Control')).toContain('no-transform')
    expect(response.headers.get('Content-Security-Policy')).toContain("script-src 'self'")
    expect(html).toContain('<template id="first-view">')
    expect(html).toContain('id="first-data"')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<script>alert')
    expect(html).not.toContain('Bearer secret')
    expect(JSON.stringify(fetch.mock.calls)).not.toMatch(/secret|who=me/)
    expect(html.trimEnd().endsWith('</html>')).toBe(true)
  })

  it.each([
    ['unknown', null, 404],
    ['closed', { ...posting, status: 'CLOSED', closedAt: '2026-11-02T00:00:00Z' }, 200],
  ])('answers an %s posting with the plain shell', async (_, data, status) => {
    api(data, status)
    const { response, html } = await get(`/postings/${ID}`)
    expect(response.status).toBe(200)
    expect(html).not.toContain('first-view')
    expect(html).toContain('<div id="root">')
  })

  it('stays out of the page the app opens', async () => {
    api(posting)
    expect((await get(`/postings/${ID}?theme=dark`)).html).not.toContain('first-view')
  })

  it('renders the home page once', async () => {
    const render = vi.fn(renderFirstView)
    const own = createHandler(read('public/_headers'), render)
    for (let i = 0; i < 3; i += 1) await own.fetch(new Request(`${ORIGIN}/`), env)
    expect(render).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['00:30', '2026-12-25T15:30:00Z', 'D-3'],
    ['08:30', '2026-12-25T23:30:00Z', 'D-3'],
    ['23:30', '2026-12-26T14:30:00Z', 'D-3'],
  ])('says the same at %s Korean time in a server on UTC and a reader in Seoul', (_, instant, day) => {
    vi.useFakeTimers({ now: new Date(instant), toFake: ['Date'] })
    const zone = process.env.TZ
    const due = { ...posting, deadline: '2026-12-29' }
    const at = (tz: string) => {
      process.env.TZ = tz
      return renderFirstView(`/postings/${ID}`, due)
    }
    const server = at('UTC')
    const reader = at('Asia/Seoul')
    process.env.TZ = zone
    vi.useRealTimers()
    expect(server).toContain(day)
    expect(reader).toBe(server)
  })

  it.each([['gzip'], ['identity']])('ends quietly when a reader leaves before the second part (%s)', async (encoding) => {
    let answer = (_: Response) => {}
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    const response = await handler.fetch(new Request(`${ORIGIN}/postings/${ID}`, { headers: { 'Accept-Encoding': encoding } }), env)
    const reader = response.body!.getReader()
    await reader.read()
    await reader.cancel()
    answer(Response.json({ data: posting }))
    await new Promise((resolve) => setTimeout(resolve, 50))
  })

  const today = async (path: string) => (await createHandler(read('public/_headers')).fetch(new Request(`${ORIGIN}${path}`), env)).text()

  it('ends the page as it is today when the API does not answer in time', async () => {
    vi.stubGlobal('fetch', vi.fn((_: string, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason)))))
    const started = performance.now()
    const { html } = await get(`/postings/${ID}`)
    expect(performance.now() - started).toBeLessThan(API_TIMEOUT_MS + 500)
    expect(html).toBe(await today(`/postings/${ID}`))
  })

  it('ends the page as it is today when the API fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('down'))))
    expect((await get(`/postings/${ID}`)).html).toBe(await today(`/postings/${ID}`))
  })

  it.each(['/', `/postings/${ID}`])('sends %s as today when the render throws', async (path) => {
    api(posting)
    const broken = createHandler(read('public/_headers'), () => {
      throw new Error('render')
    })
    const response = await broken.fetch(new Request(`${ORIGIN}${path}`), env)
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(await today(path))
  })

  it.each(['/', `/postings/${ID}`])('sends %s as today when the switch is off', async (path) => {
    api(posting)
    vi.resetModules()
    vi.doMock('./constants', async (original) => ({ ...(await original<typeof import('./constants')>()), FIRST_VIEW_ON: false }))
    const off = (await import('./handler')).createHandler(read('public/_headers'), renderFirstView)
    vi.doUnmock('./constants')
    const response = await off.fetch(new Request(`${ORIGIN}${path}`), env)
    expect(await response.text()).toBe(await today(path))
  })

  it('leaves a crawler what it had', async () => {
    api(posting)
    const { html } = await get('/', { 'User-Agent': 'Googlebot' })
    expect(html).not.toContain('first-view')
  })
})
