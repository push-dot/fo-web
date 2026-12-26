import { afterEach, describe, expect, it, vi } from 'vitest'
import { maskSensitiveNumbers } from '@web/core/generated/sensitive-numbers'
import { vectors } from '@web/testing/sensitive-number-vectors'
import { decoded } from '@web/core/utils/decoded'
import { REPORT_BODY_MAX, REPORT_FIELD_MAX, REPORT_RATE_KEYS_MAX, REPORT_RATE_LIMIT } from './constants'
import { logReport } from './report'

const ORIGIN = 'https://push.devcyjoon.tech'

let seq = 0

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/_report`, {
    method: 'POST',
    body,
    headers: { Origin: ORIGIN, 'CF-Connecting-IP': `10.0.0.${(seq += 1)}`, ...headers },
  })

afterEach(() => vi.restoreAllMocks())

const { today, masked, kept } = vectors()

const logged = async (body: object, handle = logReport) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  log.mockClear()
  await handle(post(JSON.stringify(body)))
  return JSON.parse(String(log.mock.calls[0]?.[1])) as Record<string, string>
}

const withoutRule = async () => {
  vi.resetModules()
  vi.doMock('@web/core/generated/sensitive-numbers', () => ({ maskSensitiveNumbers: (text: string) => text }))
  const { logReport: handle } = await import('./report')
  vi.doUnmock('@web/core/generated/sensitive-numbers')
  return handle
}

describe('sensitive numbers in the log', () => {
  afterEach(() => vi.useRealTimers())

  it('masks every case of the shared list in every text field', async () => {
    vi.useFakeTimers({ now: new Date(today), toFake: ['Date'] })
    const plain = await withoutRule()
    for (const { text, masked: hidden } of masked) {
      const fields = (value: string) => (text.length > 100 ? { message: value } : { message: value, stack: value, path: value, build: value, app: value, version: value })
      expect(await logged(fields(text)), text).toEqual(await logged(fields(maskSensitiveNumbers(decoded(text))), plain))
      expect((await logged(fields(text))).message, text).not.toBe(text)
      expect(maskSensitiveNumbers(text), text).toBe(hidden)
    }
  })

  it('leaves the kept cases as they were logged before the rule', async () => {
    vi.useFakeTimers({ now: new Date(today), toFake: ['Date'] })
    const plain = await withoutRule()
    for (const text of kept) expect(await logged({ message: text }), text).toEqual(await logged({ message: text }, plain))
  })

  it('leaves no half of a number at the cut', async () => {
    const { message } = await logged({ message: `${'x'.repeat(REPORT_FIELD_MAX - 10)} 900101-1234567` })
    expect(message).toHaveLength(REPORT_FIELD_MAX)
    expect(message).not.toContain('-12')
  })
})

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

  it('replaces invite codes in every logged field', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const body = JSON.stringify({
      message: 'open /invite/ABCD1234',
      stack: 'at https://push.devcyjoon.tech/invite/WXYZ9876/app.js:1:2',
      path: '/invite/ABCD1234',
    })
    expect((await logReport(post(body))).status).toBe(204)
    const logged = String(log.mock.calls[0]?.[1])
    expect(logged).not.toMatch(/ABCD1234|WXYZ9876/)
    expect(JSON.parse(logged)).toMatchObject({ message: 'open /invite/[code]', path: '/invite/[code]' })
  })

  it('rejects another origin or a missing one with 403', async () => {
    expect((await logReport(post('{}', { Origin: 'https://evil.test' }))).status).toBe(403)
    const request = new Request(`${ORIGIN}/_report`, { method: 'POST', body: '{}' })
    expect((await logReport(request)).status).toBe(403)
  })

  it('keeps the build and the browser, and no id or phone number of a person', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const body = JSON.stringify({ message: 'no 010-1234-5678', path: '/profiles/11111111-2222-4333-8444-555555555555', build: '/assets/index-DSlDR5VY.js', app: 'push-web-company', version: 'b39da0d1' })
    const agent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
    expect((await logReport(post(body, { 'User-Agent': agent }))).status).toBe(204)
    expect(JSON.parse(String(log.mock.calls.at(-1)?.[1]))).toEqual({ message: 'no [phone]', stack: '', path: '/profiles/[id]', build: '/assets/index-DSlDR5VY.js', app: 'push-web-company', version: 'b39da0d1', browser: 'Safari 18 iOS' })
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

  it.each([
    ['paymentKey=tgen_abc&authKey=bln_def', /tgen_abc|bln_def/],
    ['{"paymentKey":"tgen_abc","authKey":"bln_def"}', /tgen_abc|bln_def/],
    ['Invalid token: eyJhbGci.eyJzdWIi.sigpart', /eyJhbGci/],
    ['Bearer sk_live_abc123', /sk_live_abc123/],
    ['redirect to ?token=abc999', /abc999/],
    ['%3Ftoken%3Dabc999', /abc999/],
    ['id_token=xyz777 code=ok123', /xyz777|ok123/],
  ])('hides secrets in %s', async (message, leaked) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await logReport(post(JSON.stringify({ message })))).status).toBe(204)
    expect(String(log.mock.calls[0]?.[1])).not.toMatch(leaked)
  })

  it('answers 400 for a JSON body that is null or not an object', async () => {
    expect((await logReport(post('null'))).status).toBe(400)
    expect((await logReport(post('42'))).status).toBe(400)
  })

  it('drops the oldest client when the table is full instead of resetting everyone', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const victim = { 'CF-Connecting-IP': '198.51.100.1' }
    for (let i = 0; i < REPORT_RATE_LIMIT; i += 1) await logReport(post('{}', victim), 5000)
    for (let i = 0; i < REPORT_RATE_KEYS_MAX - 1; i += 1) await logReport(post('{}', { 'CF-Connecting-IP': `ip-${i}` }), 5000)
    expect((await logReport(post('{}', victim), 5000)).status).toBe(429)
  })
})
