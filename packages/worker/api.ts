import { API_ANSWER_HEADERS, API_BASE_URL, API_PATHS, API_PREFIX, API_SESSION_COOKIE } from './constants'

export type Gateway = { fetch: (request: Request) => Promise<Response> }

const HIDDEN_PATH = /%(2e|2f|5c|25)/i

const CALLER_HEADERS = /^(x-push-.*|x-real-ip|x-forwarded-for)$/

const isListed = (pathname: string) => {
  if (!pathname.startsWith(API_PREFIX) || HIDDEN_PATH.test(pathname)) return false
  const segments = pathname.slice(API_PREFIX.length).split('/')
  return API_PATHS.includes(segments[0]!) && segments.every(Boolean)
}

const scrubbed = (headers: Headers) => {
  for (const name of [...headers.keys()]) if (CALLER_HEADERS.test(name)) headers.delete(name)
  const session = (headers.get('Cookie') ?? '').split(';').map((pair) => pair.trim()).filter((pair) => pair.startsWith(`${API_SESSION_COOKIE}=`))
  if (session.length) headers.set('Cookie', session.join('; '))
  else headers.delete('Cookie')
}

const closed = (status: number) => new Response(null, { status, headers: { ...API_ANSWER_HEADERS, 'Cache-Control': 'no-store' } })

const guarded = (answer: Response) => {
  const headers = new Headers(answer.headers)
  for (const name of [...headers.keys()]) if (name.startsWith('access-control-')) headers.delete(name)
  for (const [name, value] of Object.entries(API_ANSWER_HEADERS)) headers.set(name, value)
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'private, no-store')
  return new Response(answer.body, { status: answer.status, statusText: answer.statusText, headers })
}

export const forwardApi = async (request: Request, gateway: Gateway) => {
  const url = new URL(request.url)
  if (request.method === 'OPTIONS') return closed(204)
  if (!isListed(url.pathname)) return closed(404)
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.headers.get('Origin') !== url.origin) return closed(403)
  try {
    const onward = new Request(new URL(url.pathname + url.search, API_BASE_URL), request)
    scrubbed(onward.headers)
    return guarded(await gateway.fetch(onward))
  } catch (error) {
    console.error('api-binding', error instanceof Error ? error.name : 'unknown')
    return closed(502)
  }
}
