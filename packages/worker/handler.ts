import { isPostingClosed } from '@web/features/postings/utils/posting-meta'
import { isPostingId } from '@web/features/postings/utils/posting-missing'
import { forwardApi, type Gateway } from './api'
import { ALL_PAGES, API_ROUTE, ASSETS_PREFIX, ASSOCIATION_BODY, ASSOCIATION_PATH, CRAWLER_AGENT, FIRST_VIEW_ON, HTML_CACHE_CONTROL, HTML_TYPE, JOBS_LIMIT, JSON_TYPE, NOT_FOUND, REPORT_PATH, SHELL_PATH, SITEMAP_LIMIT, SITEMAP_PATH, XML_TYPE } from './constants'
import { htmlResponse, streamedHtmlResponse } from './compress'
import { splitAtRoot, withContent, type PageContent } from './html'
import { legalAddress, legalPage } from './legal'
import { createPageFiles } from './page-files'
import { homePage, invitePage, isInvitePath, jobsPage, missingPostingPage, postingPage, routePage, withPostingUrls } from './pages'
import { fetchPosting, fetchPostings, fetchShownList, fetchShownPosting, type Later } from './postings'
import { logReport } from './report'
import { matchRoute, NOT_FOUND_META } from './routes'
import { headersFor } from './security-headers'
import { jobsRedirect } from './jobs-redirect'
import { hostMove } from '@web/core/config/hosts'
import { sideOf, type Side } from '@web/core/config/side'
import { sideFile, sideStartPage } from './hosts'

export type Env = { ASSETS: { fetch: (input: Request | string) => Promise<Response> }; API?: Gateway }

export type WorkerContext = { waitUntil: (work: Promise<unknown>) => void }

const isCrawler = (request: Request) => CRAWLER_AGENT.test(request.headers.get('User-Agent') ?? '')

const canonicalPath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname)

const pageContent = async (pathname: string, crawler: boolean, side: Side | null): Promise<PageContent> => {
  if (side && pathname === '/') return sideStartPage(side, crawler)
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
    if (status === NOT_FOUND) return missingPostingPage(path, true)
  }
  if (route.kind === 'jobs' && crawler) return jobsPage((await fetchPostings(JOBS_LIMIT)).data ?? [], path)
  return route.meta ? routePage(route.meta, path) : { meta: { path }, body: '' }
}

export type RenderFirstView = (path: string, posting?: { id: string }, list?: object) => string

const APP_QUERIES = ['theme', 'mock']

const firstViewOf = async (url: URL, render: RenderFirstView, later: Later) => {
  if (APP_QUERIES.some((name) => url.searchParams.has(name))) return ''
  const matched = matchRoute(url.pathname)
  const side = sideOf(url.hostname)
  if (side === 'personal' && !url.search && (url.pathname === '/' || url.pathname === '/jobs')) {
    const list = await fetchShownList(later)
    return list ? render(url.pathname, undefined, list) : ''
  }
  if (matched?.path === '/' && url.pathname === '/') return side ? '' : render('/')
  const id = matched?.route.kind === 'posting' ? (matched.params[0] ?? '') : ''
  if (!isPostingId(id)) return ''
  const { data } = await fetchShownPosting(id)
  return data && !isPostingClosed(data, Date.now()) ? render(url.pathname, data) : ''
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

export const createHandler = (headersFile: string, render?: RenderFirstView) => {
  const pageHeaders = headersFor(headersFile, ALL_PAGES)
  const inviteHeaders = headersFor(headersFile, '/invite/*')
  const pageFiles = createPageFiles()
  let home: string | undefined
  const renderOnce: RenderFirstView | undefined = render && ((path, posting, list) => (posting || list ? render(path, posting, list) : (home ??= render(path))))
  return {
    fetch: async (request: Request, env: Env, ctx?: WorkerContext) => {
      if (env.API && new URL(request.url).pathname.startsWith(API_ROUTE)) return forwardApi(request, env.API)
      if (request.method === 'POST' && new URL(request.url).pathname === REPORT_PATH) return logReport(request)
      if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request)
      const url = new URL(request.url)
      if (url.pathname === ASSOCIATION_PATH) {
        return new Response(request.method === 'HEAD' ? null : ASSOCIATION_BODY, {
          status: 200,
          headers: { 'Content-Type': JSON_TYPE },
        })
      }
      const moved = jobsRedirect(url)
      if (moved) return moved
      const across = hostMove(url)
      if (across) return new Response(null, { status: 302, headers: { Location: across } })
      const own = await sideFile(url, () => env.ASSETS.fetch(request))
      if (own) return own
      if (url.pathname.startsWith(ASSETS_PREFIX)) return new Response(null, { status: NOT_FOUND, headers: { 'Cache-Control': 'no-store' } })
      if (url.pathname === SITEMAP_PATH) return request.method === 'GET' ? sitemap(request, env) : env.ASSETS.fetch(request)
      const crawler = request.method === 'GET' && isCrawler(request)
      const first = FIRST_VIEW_ON && renderOnce && request.method === 'GET' && !crawler ? firstViewOf(url, renderOnce, (work) => (ctx ? ctx.waitUntil(work) : void work)).catch(() => '') : null
      const side = sideOf(url.hostname)
      const [shell, content, preloads] = await Promise.all([
        env.ASSETS.fetch(new URL(SHELL_PATH, url).href),
        pageContent(url.pathname, crawler, side),
        side && !crawler ? pageFiles(env, url, matchRoute(url.pathname)?.route.path) : '',
      ])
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
      const html = withContent(await shell.text(), preloads ? { ...content, head: `${content.head ?? ''}${preloads}` } : content, url)
      const init = { status: content.status ?? shell.status, headers }
      const parts = first && splitAtRoot(html)
      if (!parts) return htmlResponse(request, html, init)
      return streamedHtmlResponse(request, parts[0], first.then((view) => `${view}${parts[1]}`), init)
    },
  }
}
