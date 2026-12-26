import type { ApiErrorBody, Session } from '@push/api-client'
import { expect, test as base, type Page, type Route } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

type Mock = typeof import('../mock/index')
type SessionModule = typeof import('@web/core/session/session')

const API = 'https://push-be.youngjoon568.workers.dev/api/v1'
const SESSION_KEY = 'push-web-session'
const OWN_API = process.env.VITE_OWN_API === '1'

export type Persona = Parameters<Mock['mockSession']>[0]
export type Fault = 500 | 422 | 404 | 403 | 401 | 400 | 'offline' | 'lost'
type Sent = { method: string; path: string; body: unknown; text: string; key?: string }

export const SENTENCE = '지금은 저장할 수 없어요'

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export class FakeServer {
  readonly sent: Sent[] = []
  readonly leaks: string[] = []
  private faults = new Map<string, Fault[]>()
  private answers = new Map<string, () => unknown>()
  private lists = new Map<string, unknown[][]>()
  private gates = new Map<string, Promise<void>>()
  private replies = new Map<string, Response>()
  private cut = false
  busy = 0

  constructor(
    private page: Page,
    private origin: string,
    private mock: Mock,
    private session: SessionModule,
  ) {}

  async start() {
    await this.page.context().route('**/*', async (route) => {
      this.busy += 1
      try {
        await this.handle(route)
      } finally {
        this.busy -= 1
      }
    })
  }

  async signIn(kind: Persona) {
    const session = this.signedIn(kind)
    this.session.sessionStore.save(session)
    await this.page.addInitScript(
      ([key, value]) => {
        if (sessionStorage.getItem('e2e-signed')) return
        sessionStorage.setItem('e2e-signed', '1')
        localStorage.setItem(key!, value!)
      },
      [SESSION_KEY, JSON.stringify(session)],
    )
  }

  sessionText(kind: Persona) {
    return JSON.stringify(this.signedIn(kind))
  }

  private signedIn(kind: Persona): Session {
    this.mock.setMockPersona(kind)
    return this.mock.mockSession(kind)
  }

  expire() {
    this.cut = true
  }

  restoreSignIn() {
    this.cut = false
  }

  fail(key: string, fault: Fault) {
    this.faults.set(key, [...(this.faults.get(key) ?? []), fault])
  }

  restore(key: string) {
    this.faults.delete(key)
  }

  async read<T>(path: string): Promise<T> {
    const response = await this.mock.mockFetch(`${API}${path}`, { headers: { Authorization: 'Bearer e2e' } })
    return ((await response.json()) as { data: T }).data
  }

  async write(path: string, body: unknown) {
    const response = await this.mock.mockFetch(`${API}${path}`, { method: 'PATCH', headers: { Authorization: 'Bearer e2e', 'content-type': 'application/json' }, body: JSON.stringify(body) })
    expect(response.status).toBe(200)
  }

  answer<T>(key: string, data: () => T) {
    this.answers.set(key, data)
  }

  paged(key: string, pages: unknown[][]) {
    this.lists.set(key, pages)
  }

  hold(key: string) {
    let release = () => {}
    this.gates.set(key, new Promise<void>((resolve) => (release = resolve)))
    return () => {
      this.gates.delete(key)
      release()
    }
  }

  of(key: string) {
    return this.sent.filter((item) => `${item.method} ${item.path}` === key)
  }

  private own(url: string) {
    const at = new URL(url)
    return at.origin.replace(/\/\/(personal|company)\./, '//') === this.origin
  }

  private async handle(route: Route) {
    const request = route.request()
    const url = request.url()
    const at = new URL(url)
    const asked = this.own(url) && at.pathname.startsWith('/api/v1/')
    if (!asked && (this.own(url) || url.startsWith('data:') || url.startsWith('blob:'))) return route.continue()
    if (asked !== OWN_API || (!asked && !url.startsWith(`${API}/`))) {
      this.leaks.push(url)
      return route.abort()
    }
    const method = request.method()
    const path = at.pathname.slice(new URL(API).pathname.length)
    const key = `${method} ${path}`
    const bytes = request.postDataBuffer()
    const text = bytes?.toString('utf8') ?? ''
    this.sent.push({ method, path, body: parsed(text), text, key: request.headers()['idempotency-key'] })
    await this.gates.get(key)
    if (path === '/auth/phone/verify' || path === '/auth/email/login') this.cut = false
    const refused = this.cut && (path === '/auth/refresh' || !!request.headers()['authorization'])
    const fault = refused ? 401 : this.faults.get(key)?.shift()
    if (fault === 'offline') return route.abort('internetdisconnected')
    const forward = async () => this.mock.mockFetch(new Request(`${API}${path}${at.search}`, { method, headers: await request.allHeaders().then(clean), body: bytes ? new Uint8Array(bytes) : null }))
    const sameKey = request.headers()['idempotency-key']
    if (fault === 'lost') {
      const done = await forward()
      if (sameKey) this.replies.set(sameKey, done)
      return route.abort('internetdisconnected')
    }
    const replay = sameKey ? this.replies.get(sameKey)?.clone() : undefined
    const response = fault
      ? this.failure(fault)
      : replay
        ? replay
      : this.lists.has(key)
        ? Response.json(pageOf(this.lists.get(key)!, new URL(url).searchParams.get('cursor')))
        : this.answers.has(key)
        ? Response.json({ data: this.answers.get(key)!() })
        : await forward()
    if (key === 'POST /auth/email/login' && response.ok) this.mock.setMockPersona(this.mock.loginPersona((parsed(text) as { email: string }).email))
    await route.fulfill({
      status: response.status,
      headers: { ...Object.fromEntries(response.headers), 'access-control-allow-origin': request.headers()['origin'] ?? this.origin, 'access-control-allow-credentials': 'true' },
      body: Buffer.from(await response.arrayBuffer()),
    })
  }

  private failure(status: Exclude<Fault, 'offline' | 'lost'>) {
    const error: ApiErrorBody =
      status === 400
        ? { code: 'VALIDATION_ERROR', message: 'refused' }
        : status === 422
        ? { code: 'UNSUPPORTED_CLAIM', message: 'refused', userMessage: SENTENCE }
        : status === 404
          ? { code: 'NOT_FOUND', message: 'not found' }
          : status === 403
          ? { code: 'FORBIDDEN', message: 'forbidden' }
          : status === 401
          ? { code: 'UNAUTHENTICATED', message: 'expired' }
          : { code: 'INTERNAL', message: 'internal error' }
    return Response.json({ error }, { status })
  }
}

const pageOf = (pages: unknown[][], cursor: string | null) => {
  const at = Number(cursor ?? 0)
  const hasMore = at + 1 < pages.length
  return { data: pages[at] ?? [], page: { nextCursor: hasMore ? String(at + 1) : null, hasMore, total: pages.flat().length } }
}

const clean = (headers: Record<string, string>) => Object.fromEntries(Object.entries(headers).filter(([name]) => !name.startsWith(':')))

export const test = base.extend<{ fake: FakeServer }, { vite: ViteDevServer }>({
  vite: [
    async ({}, use, { parallelIndex }) => {
      const vite = await createServer({
        cacheDir: `node_modules/.vite-e2e-${parallelIndex}`,
        mode: 'test',
        appType: 'custom',
        logLevel: 'error',
        server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true },
      })
      await use(vite)
      await vite.close()
    },
    { scope: 'worker' },
  ],
  fake: [async ({ page, baseURL, vite }, use) => {
    vite.moduleGraph.invalidateAll()
    const mock = (await vite.ssrLoadModule('/packages/testing/mock/index.ts')) as Mock
    const session = (await vite.ssrLoadModule('/packages/core/session/session.ts')) as SessionModule
    const fake = new FakeServer(page, new URL(baseURL!).origin, mock, session)
    await fake.start()
    await use(fake)
    expect(fake.leaks).toEqual([])
  }, { auto: true }],
})

export { expect }
