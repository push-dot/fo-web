import {
  REPORT_BODY_MAX,
  REPORT_FIELD_MAX,
  REPORT_RATE_KEYS_MAX,
  REPORT_RATE_LIMIT,
  REPORT_RATE_WINDOW_MS,
} from './constants'

const hits = new Map<string, { count: number; resetAt: number }>()

const limited = (key: string, now: number) => {
  const hit = hits.get(key)
  if (!hit || hit.resetAt <= now) {
    if (hits.size >= REPORT_RATE_KEYS_MAX) hits.clear()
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
  (typeof value === 'string' ? value : '')
    .replace(/([\w/.:-])[?#][^\s"')\]]*/g, '$1')
    .replace(/[^\s@/]+@[^\s@/]+\.[^\s@/]+/g, '[email]')
    .slice(0, REPORT_FIELD_MAX)

export const logReport = async (request: Request, now = Date.now()) => {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response(null, { status: 403 })
  if (limited(request.headers.get('CF-Connecting-IP') ?? 'unknown', now)) return new Response(null, { status: 429 })
  const text = await readCapped(request)
  if (text === null) return new Response(null, { status: 413 })
  let body: Record<string, unknown>
  try {
    body = JSON.parse(text)
  } catch {
    return new Response(null, { status: 400 })
  }
  console.error('client-error', JSON.stringify({ message: scrub(body.message), stack: scrub(body.stack), path: scrub(body.path) }))
  return new Response(null, { status: 204 })
}
