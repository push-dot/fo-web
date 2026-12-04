import { afterEach, describe, expect, it, vi } from 'vitest'
import { REPORT_BODY_MAX, REPORT_RATE_LIMIT } from './constants'
import { logReport } from './report'

const ORIGIN = 'https://push-fo-web.youngjoon568.workers.dev'

let seq = 0

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/_report`, {
    method: 'POST',
    body,
    headers: { Origin: ORIGIN, 'CF-Connecting-IP': `10.0.0.${(seq += 1)}`, ...headers },
  })

afterEach(() => vi.restoreAllMocks())

describe('logReport', () => {
  it('logs only the known fields with query strings, fragments and emails removed', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const body = JSON.stringify({
      message: 'failed https://x.test/auth/verify?token=abc123 for a@b.co',
      stack: 'at https://x.test/assets/a.js?v=1:1:2',
      path: '/auth/callback?code=secret',
      extra: 'dropped',
    })
    expect((await logReport(post(body))).status).toBe(204)
    const logged = String(log.mock.calls[0]?.[1])
    expect(logged).not.toMatch(/abc123|secret|a@b\.co|dropped|v=1/)
    expect(JSON.parse(logged)).toMatchObject({ message: 'failed https://x.test/auth/verify for [email]', path: '/auth/callback' })
  })

  it('rejects another origin or a missing one with 403', async () => {
    expect((await logReport(post('{}', { Origin: 'https://evil.test' }))).status).toBe(403)
    const request = new Request(`${ORIGIN}/_report`, { method: 'POST', body: '{}' })
    expect((await logReport(request)).status).toBe(403)
  })

  it('answers 413 when the streamed body passes the cap, even without Content-Length', async () => {
    const chunk = new TextEncoder().encode('x'.repeat(REPORT_BODY_MAX))
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(chunk)
        controller.enqueue(chunk)
        controller.close()
      },
    })
    const request = new Request(`${ORIGIN}/_report`, {
      method: 'POST',
      body: stream,
      headers: { Origin: ORIGIN },
      duplex: 'half',
    } as RequestInit)
    expect((await logReport(request)).status).toBe(413)
  })

  it('answers 400 for a body that is not JSON', async () => {
    expect((await logReport(post('nope'))).status).toBe(400)
  })

  it('answers 429 after the per-client limit and recovers after the window', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const ip = { 'CF-Connecting-IP': '203.0.113.9' }
    for (let i = 0; i < REPORT_RATE_LIMIT; i += 1) expect((await logReport(post('{}', ip), 1000)).status).toBe(204)
    expect((await logReport(post('{}', ip), 1000)).status).toBe(429)
    expect((await logReport(post('{}', ip), 1000 + 61_000)).status).toBe(204)
  })
})
