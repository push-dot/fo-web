import { pageOrigin, sideOf, type Side } from '../src/shared/config/side'
import { SITE_ORIGIN } from '../src/shared/seo/constants'
import { ROUTE_HANDLE } from '../src/app/constants'
import { SITEMAP_LIMIT, XML_TYPE } from './constants'
import type { PageContent } from './html'
import { jobsPage, routePage, withPostingUrls } from './pages'
import { fetchPostings } from './postings'

const EMPTY_SITEMAP = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n'

export const sideStartPage = async (side: Side, crawler: boolean): Promise<PageContent> => {
  if (side === 'company') return routePage(ROUTE_HANDLE.login.meta, '/')
  return crawler ? jobsPage((await fetchPostings(SITEMAP_LIMIT)).data ?? [], '/jobs') : routePage(ROUTE_HANDLE.jobs.meta, '/jobs')
}

const sitemapFor = async (url: URL, side: Side) => {
  if (side === 'company') return EMPTY_SITEMAP
  const own = EMPTY_SITEMAP.replace('</urlset>', `  <url><loc>${url.origin}/jobs</loc></url>\n</urlset>`)
  return withPostingUrls(own, (await fetchPostings(SITEMAP_LIMIT)).data ?? []).replaceAll(SITE_ORIGIN, pageOrigin(url, '/postings/'))
}

export const sideFile = async (url: URL, asset: () => Promise<Response>) => {
  const side = sideOf(url.hostname)
  if (!side) return url.pathname === '/robots.txt' ? asset() : null
  if (url.pathname === '/sitemap.xml') return new Response(await sitemapFor(url, side), { headers: { 'Content-Type': XML_TYPE } })
  if (url.pathname !== '/robots.txt') return null
  const file = await asset()
  return new Response((await file.text()).replaceAll(SITE_ORIGIN, url.origin), { status: file.status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
