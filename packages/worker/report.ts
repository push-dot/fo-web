import { maskSensitiveNumbers } from '@web/core/generated/sensitive-numbers'
import { decoded } from '@web/core/utils/decoded'
import { redactInviteCode } from '@web/core/utils/redact-invite'
import {
  REPORT_BODY_MAX,
  REPORT_FIELD_MAX,
  REPORT_RATE_KEYS_MAX,
  REPORT_RATE_LIMIT,
  REPORT_RATE_WINDOW_MS,
} from './constants'

const SECRET_PAIR = /\b(token|id_token|access_token|refresh_token|code|paymentKey|authKey|customerKey|secret)(["']?\s*[:=]\s*["']?)[^\s"'&,}]+/gi

const PERSONAL_ID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

const PHONE = /\b01[016789][-. ]?\d{3,4}[-. ]?\d{4}\b/g

const BROWSERS: [string, RegExp][] = [
  ['KakaoTalk', /KAKAOTALK (\d+)/],
  ['Samsung', /SamsungBrowser\/(\d+)/],
  ['Edge', /Edg\w*\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Safari', /Version\/(\d+)[\d.]* .*Safari/],
  ['WebView', /AppleWebKit\/(\d+)/],
]

const SYSTEMS: [string, RegExp][] = [['iOS', /iPhone|iPad/], ['Android', /Android/], ['Windows', /Windows/], ['Mac', /Macintosh/], ['Linux', /Linux/]]

const browserOf = (agent: string) => {
  const found = BROWSERS.find(([, pattern]) => pattern.test(agent))
  const system = SYSTEMS.find(([, pattern]) => pattern.test(agent))?.[0]
  return [found ? `${found[0]} ${found[1].exec(agent)?.[1]}` : 'other', system].filter(Boolean).join(' ')
}

const hits = new Map<string, { count: number; resetAt: number }>()

const limited = (key: string, now: number) => {
  const hit = hits.get(key)
  if (!hit || hit.resetAt <= now) {
    hits.delete(key)
    if (hits.size >= REPORT_RATE_KEYS_MAX) hits.delete(hits.keys().next().value as string)
    hits.set(key, { count: 1, resetAt: now + REPORT_RATE_WINDOW_MS })
    return false
  }
  hit.count += 1
  return hit.count > REPORT_RATE_LIMIT
}

const readCapped = async (request: Request) => {
  if (Number(request.headers.get('Content-Length') ?? 0) > REPORT_BODY_MAX) return null
  const reader = request.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > REPORT_BODY_MAX) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(await new Blob(chunks).arrayBuffer())
}

const scrub = (value: unknown) =>
  maskSensitiveNumbers(decoded(typeof value === 'string' ? value : ''))
    .replace(/([\w/.:-])[?#][^\s"')\]]*/g, '$1')
    .replace(/(^|\s)[?#]\S*/g, '$1')
    .replace(SECRET_PAIR, '$1$2[redacted]')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[jwt]')
    .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/[^\s@/]+@[^\s@/]+\.[^\s@/]+/g, '[email]')
    .replace(PERSONAL_ID, '[id]')
    .replace(PHONE, '[phone]')
    .slice(0, REPORT_FIELD_MAX)

export const logReport = async (request: Request, now = Date.now()) => {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response(null, { status: 403 })
  if (limited(request.headers.get('CF-Connecting-IP') ?? 'unknown', now)) return new Response(null, { status: 429 })
  const text = await readCapped(request)
  if (text === null) return new Response(null, { status: 413 })
  let body: Record<string, unknown> | null
  try {
    body = JSON.parse(text)
  } catch {
    return new Response(null, { status: 400 })
  }
  if (!body || typeof body !== 'object') return new Response(null, { status: 400 })
  console.error(
    'client-error',
    JSON.stringify({
      message: redactInviteCode(scrub(body.message)),
      stack: redactInviteCode(scrub(body.stack)),
      path: redactInviteCode(scrub(body.path)),
      build: scrub(body.build),
      app: scrub(body.app),
      version: scrub(body.version),
      browser: browserOf(request.headers.get('User-Agent') ?? ''),
    }),
  )
  return new Response(null, { status: 204 })
}
