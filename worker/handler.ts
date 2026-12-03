import { ALL_PAGES, CRAWLER_AGENT, HTML_TYPE, JOBS_PATH, NOT_FOUND, POSTING_PATH, SHELL_PATH } from './constants'
import { withContent, type PageContent } from './html'
import { jobsPage, missingPage, postingPage } from './pages'
import { fetchPosting, fetchPostings } from './postings'
import { headersFor } from './security-headers'

export type Env = { ASSETS: { fetch: (input: Request | string) => Promise<Response> } }

const isCrawler = (request: Request) => CRAWLER_AGENT.test(request.headers.get('User-Agent') ?? '')

const pageContent = async (url: URL): Promise<PageContent | null> => {
  const postingId = POSTING_PATH.exec(url.pathname)?.[1]
  if (postingId) {
    const { status, data } = await fetchPosting(postingId)
    if (data) return postingPage(data)
    return status === NOT_FOUND ? missingPage : null
  }
  if (JOBS_PATH.test(url.pathname)) return jobsPage((await fetchPostings()).data ?? [])
  return null
}

export const createHandler = (headersFile: string) => {
  const pageHeaders = headersFor(headersFile, ALL_PAGES)
  return {
    fetch: async (request: Request, env: Env) => {
      if (request.method !== 'GET') return env.ASSETS.fetch(request)
      const url = new URL(request.url)
      const [shell, content] = await Promise.all([
        env.ASSETS.fetch(new URL(SHELL_PATH, url).href),
        isCrawler(request) ? pageContent(url) : null,
      ])
      if (!shell.ok) return shell
      const headers = new Headers(shell.headers)
      for (const [name, value] of pageHeaders) headers.set(name, value)
      headers.set('Content-Type', HTML_TYPE)
      headers.set('Vary', 'User-Agent')
      headers.delete('Content-Length')
      headers.delete('ETag')
      const html = await shell.text()
      return new Response(content ? withContent(html, content) : html, { status: content?.status ?? shell.status, headers })
    },
  }
}
