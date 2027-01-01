import { XML_TYPE } from './constants'
import type { Env, WorkerContext } from './handler'
import { EMPTY_SITEMAP } from './hosts'

type Fetch = (request: Request, env: Env, ctx?: WorkerContext) => Promise<Response>

const closed = (pathname: string) => {
  if (pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  return pathname === '/sitemap.xml' ? new Response(EMPTY_SITEMAP, { headers: { 'Content-Type': XML_TYPE } }) : null
}

const unindexed = (answer: Response) => {
  try {
    answer.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return answer
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    return unindexed(new Response(answer.body, { status: answer.status, statusText: answer.statusText, headers: new Headers(answer.headers) }))
  }
}

export const stagingAnswer = (fetch: Fetch): Fetch => async (request, env, ctx) => unindexed(closed(new URL(request.url).pathname) ?? (await fetch(request, env, ctx)))
