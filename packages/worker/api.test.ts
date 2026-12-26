import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL, API_PATHS } from './constants'
import { createHandler, type Env } from './handler'

const indexHtml = readFileSync('index.html', 'utf8')
const headersFile = readFileSync('public/_headers', 'utf8')
const PAGE = 'https://personal.push.example'
const UUID = '11111111-1111-4111-8111-111111111111'

const gateway = (answer: () => Response = () => Response.json({ data: 1 })) => {
  const seen: Request[] = []
  const env: Env = {
    ASSETS: { fetch: vi.fn(async () => new Response(indexHtml)) },
    API: { fetch: async (request) => (seen.push(request), answer()) },
  }
  return { env, seen }
}

const handler = createHandler(headersFile)

const send = (path: string, env: Env, init: RequestInit & { duplex?: 'half' } = {}) => handler.fetch(new Request(`${PAGE}${path}`, init), env)

const write = (headers: Record<string, string> = {}) => ({ method: 'POST', body: '{}', headers: { Origin: PAGE, ...headers } })

afterEach(() => vi.restoreAllMocks())

describe('the API under the page address', () => {
  it('passes a request on under the API host name, with its query and body', async () => {
    const { env, seen } = gateway()
    expect((await send('/api/v1/me/links?limit=2', env, write())).status).toBe(200)
    expect(seen[0]!.url).toBe(`${API_BASE_URL}/me/links?limit=2`)
    expect([seen[0]!.method, seen[0]!.headers.get('Origin'), await seen[0]!.text()]).toEqual(['POST', PAGE, '{}'])
  })

  it('streams an upload on without reading it first', async () => {
    const { env, seen } = gateway()
    const body = new ReadableStream({ start: (controller) => (controller.enqueue(new Uint8Array(3)), controller.close()) })
    await send('/api/v1/uploads/images', env, { method: 'POST', body, duplex: 'half', headers: { Origin: PAGE } })
    expect(seen[0]!.bodyUsed).toBe(false)
    expect((await seen[0]!.arrayBuffer()).byteLength).toBe(3)
  })

  it('ends the request behind when the reader leaves', async () => {
    const { env, seen } = gateway()
    const leave = new AbortController()
    await send('/api/v1/conversations', env, { signal: leave.signal })
    leave.abort()
    expect(seen[0]!.signal.aborted).toBe(true)
  })

  it('drops what a caller could use to pose as another, and every cookie but the session', async () => {
    const { env, seen } = gateway()
    await send('/api/v1/auth/refresh', env, write({ 'x-real-ip': '1.1.1.1', 'x-forwarded-for': '1.1.1.1', 'x-push-entrance-key': 'k', 'x-push-act-as': 'u', 'x-csrf': '1', Cookie: 'a=1; push_rt=r; _ga=2' }))
    const headers = seen[0]!.headers
    for (const name of ['x-real-ip', 'x-forwarded-for', 'x-push-entrance-key', 'x-push-act-as']) expect(headers.has(name), name).toBe(false)
    expect([headers.get('cookie'), headers.get('x-csrf')]).toEqual(['push_rt=r', '1'])
    await send('/api/v1/legal', env, { headers: { Cookie: 'a=1' } })
    expect(seen[1]!.headers.has('cookie')).toBe(false)
  })

  it.each([
    ['text/html', '<script>alert(1)</script>'],
    ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
  ])('lets no %s answer run as a page', async (type, body) => {
    const { env } = gateway(() => new Response(body, { headers: { 'Content-Type': type, 'Content-Security-Policy': "script-src 'unsafe-inline'" } }))
    const { headers } = await send('/api/v1/uploads/images/a.png', env)
    expect(headers.get('Content-Security-Policy')).toBe("default-src 'none'; frame-ancestors 'none'; sandbox")
    expect([headers.get('X-Content-Type-Options'), headers.get('Cache-Control')]).toEqual(['nosniff', 'private, no-store'])
  })

  it('keeps every cookie and the cache rule of the answer, and drops its cross-origin permission', async () => {
    const { env } = gateway(() => {
      const headers = new Headers({ 'Cache-Control': 'private, no-cache', 'Access-Control-Allow-Origin': 'https://company.push.example', 'Access-Control-Allow-Credentials': 'true' })
      headers.append('Set-Cookie', 'a=1')
      headers.append('Set-Cookie', 'b=2')
      return new Response('{}', { headers })
    })
    const { headers } = await send('/api/v1/me', env)
    expect(headers.getSetCookie()).toEqual(['a=1', 'b=2'])
    expect([headers.get('Cache-Control'), headers.get('Access-Control-Allow-Origin'), headers.get('Access-Control-Allow-Credentials')]).toEqual(['private, no-cache', null, null])
  })

  it('answers a preflight itself and permits nothing', async () => {
    const { env, seen } = gateway()
    const response = await send('/api/v1/me', env, { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'PATCH' } })
    expect([response.status, response.headers.get('Access-Control-Allow-Origin'), seen.length]).toEqual([204, null, 0])
  })

  it('takes a change only from its own page', async () => {
    const { env, seen } = gateway()
    for (const origin of ['https://company.push.example', 'null', undefined]) {
      const response = await send('/api/v1/me', env, { method: 'DELETE', headers: origin ? { Origin: origin } : {} })
      expect(response.status, origin).toBe(403)
    }
    expect(seen).toEqual([])
  })

  it.each([
    '/api/v1/internal/jobs',
    '/api/v1/me/%2e%2e/internal',
    '/api/v1/me/../internal',
    '/api/v1/me/..%2Finternal',
    '/api/v1/me/%2e%2e%2finternal',
    '/api/v1/me%2F..%2Finternal',
    '/api/v1/me/%252e%252e/internal',
    '/api/v1/me/..%5Cinternal',
    '/api/v1//internal',
    '/api/v1/me//internal',
    '/api//v1/me',
    '/api/v1/me/',
    '/api/v1/',
    '/api/v2/me',
    '/api/V1/me',
    '/api/v1/admin',
  ])('keeps %s from the gateway', async (path) => {
    const { env, seen } = gateway()
    const response = await send(path, env)
    expect([response.status, response.headers.get('Cache-Control'), seen.length]).toEqual([404, 'no-store', 0])
  })

  it('passes an encoded value of a listed path', async () => {
    const { env, seen } = gateway()
    await send(`/api/v1/companies/invites/${encodeURIComponent('a b@c')}`, env)
    await send(`/api/v1/documents/${UUID}`, env)
    expect(seen).toHaveLength(2)
  })

  it('says 502 and nothing more when the binding fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { env } = gateway(() => {
      throw new Error('secret detail')
    })
    const response = await send('/api/v1/me', env)
    expect([response.status, response.headers.get('Cache-Control'), await response.text()]).toEqual([502, 'no-store', ''])
  })

  it('is not there without the binding', async () => {
    const assets = vi.fn(async () => new Response('file'))
    const response = await handler.fetch(new Request(`${PAGE}/api/v1/me`, write()), { ASSETS: { fetch: assets } })
    expect([await response.text(), assets.mock.calls.length]).toEqual(['file', 1])
  })
})

describe('the path list', () => {
  const sources = [
    'node_modules/@push/api-client/src/endpoints.ts',
    ...readdirSync('packages/core/api').filter((name) => name.endsWith('.ts') && !name.includes('.test.')).map((name) => `packages/core/api/${name}`),
  ].map((file) => readFileSync(file, 'utf8'))
  const call = /\b(?:(?:c|http)\.(?:get|post|put|patch|delete|raw)|sameKey(?:Post|Data|Form))\b[^\n(]*\(\s*(?:'[A-Z]+',\s*)?['`]\/?([a-z-]+)/g

  it('is the paths the client asks, no more and no less', () => {
    const asked = new Set(sources.flatMap((source) => [...source.matchAll(call)].map((found) => found[1]!)))
    expect([...asked].sort()).toEqual([...API_PATHS].sort())
  })

  it('reads every request of the shared client', () => {
    const made = sources[0]!.match(/\bc\.(?:get|post|put|patch|delete|raw)\b/g)!
    expect([...sources[0]!.matchAll(call)]).toHaveLength(made.length)
  })
})
