import { isPostingId } from '../src/features/postings/utils/posting-missing'
import { ALL_PAGES, ASSETS_PREFIX, ASSOCIATION_BODY, ASSOCIATION_PATH, CRAWLER_AGENT, HTML_CACHE_CONTROL, HTML_TYPE, JOBS_LIMIT, JSON_TYPE, NOT_FOUND, REPORT_PATH, SHELL_PATH, SITEMAP_LIMIT, SITEMAP_PATH, XML_TYPE } from './constants'
import { htmlResponse } from './compress'
import { withContent, type PageContent } from './html'
import { legalAddress, legalPage } from './legal'
import { homePage, invitePage, isInvitePath, jobsPage, missingPostingPage, postingPage, routePage, withPostingUrls } from './pages'
import { fetchPosting, fetchPostings } from './postings'
import { logReport } from './report'
import { matchRoute, NOT_FOUND_META } from './routes'
import { headersFor } from './security-headers'

export type Env = { ASSETS: { fetch: (input: Request | string) => Promise<Response> } }

const isCrawler = (request: Request) => CRAWLER_AGENT.test(request.headers.get('User-Agent') ?? '')

const canonicalPath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname)

const pageContent = async (pathname: string, crawler: boolean): Promise<PageContent> => {
  if (isInvitePath(pathname)) return invitePage()
  const matched = matchRoute(pathname)
  if (!matched) return routePage(NOT_FOUND_META, canonicalPath(pathname), NOT_FOUND)
  const { route, params, path } = matched
  if (path === '/') return homePage(path)
  const legal = legalAddress(path)
  if (legal && route.meta) return legalPage(legal, routePage(route.meta, path))
  if (route.kind === 'posting' && !isPostingId(params[0] ?? '')) return missingPostingPage(path)
  if (route.kind === 'posting' && crawler) {
    const { status, data } = await fetchPosting(params[0] ?? '')
    if (data) return postingPage(data)
    if (status === NOT_FOUND) return missingPostingPage(path)
  }
  if (route.kind === 'jobs' && crawler) return jobsPage((await fetchPostings(JOBS_LIMIT)).data ?? [], path)
  return route.meta ? routePage(route.meta, path) : { meta: { path }, body: '' }
}

const sitemap = async (request: Request, env: Env) => {
  const [file, postings] = await Promise.all([env.ASSETS.fetch(request), fetchPostings(SITEMAP_LIMIT)])
  if (!file.ok || !postings.data) return file
  const headers = new Headers(file.headers)
  headers.set('Content-Type', XML_TYPE)
  headers.delete('Content-Length')
  headers.delete('ETag')
  return new Response(withPostingUrls(await file.text(), postings.data), { status: file.status, headers })
}

export const createHandler = (headersFile: string) => {
  const pageHeaders = headersFor(headersFile, ALL_PAGES)
  const inviteHeaders = headersFor(headersFile, '/invite/*')
  return {
    fetch: async (request: Request, env: Env) => {
      if (request.method === 'POST' && new URL(request.url).pathname === REPORT_PATH) return logReport(request)
      if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request)
      const url = new URL(request.url)
      if (url.pathname === ASSOCIATION_PATH) {
        return new Response(request.method === 'HEAD' ? null : ASSOCIATION_BODY, {
          status: 200,
          headers: { 'Content-Type': JSON_TYPE },
        })
      }
      if (url.pathname.startsWith(ASSETS_PREFIX)) return new Response(null, { status: NOT_FOUND, headers: { 'Cache-Control': 'no-store' } })
      if (url.pathname === SITEMAP_PATH) return request.method === 'GET' ? sitemap(request, env) : env.ASSETS.fetch(request)
      const crawler = request.method === 'GET' && isCrawler(request)
      const [shell, content] = await Promise.all([env.ASSETS.fetch(new URL(SHELL_PATH, url).href), pageContent(url.pathname, crawler)])
      if (!shell.ok) return shell
      const headers = new Headers(shell.headers)
      for (const [name, value] of pageHeaders) headers.set(name, value)
      headers.set('Cache-Control', HTML_CACHE_CONTROL)
      if (isInvitePath(url.pathname)) {
        for (const [name, value] of inviteHeaders) headers.set(name, value)
      }
      headers.set('Content-Type', HTML_TYPE)
      headers.set('Vary', 'User-Agent, Accept-Encoding')
      headers.delete('Content-Length')
      headers.delete('ETag')
      if (content.retryAfter) headers.set('Retry-After', String(content.retryAfter))
      const html = withContent(await shell.text(), content)
      return htmlResponse(request, html, { status: content.status ?? shell.status, headers })
    },
  }
}
