import { ALL_PAGES, HTML_TYPE, JOBS_PATH, POSTING_PATH, SHELL_PATH } from './constants'
import { withContent, type PageContent } from './html'
import { jobsPage, postingPage } from './pages'
import { fetchPosting, fetchPostings } from './postings'
import { headersFor } from './security-headers'

export type Env = { ASSETS: { fetch: (input: Request | string) => Promise<Response> } }

const pageContent = async (url: URL): Promise<PageContent | null> => {
  const postingId = POSTING_PATH.exec(url.pathname)?.[1]
  if (postingId) {
    const posting = await fetchPosting(postingId)
    return posting && postingPage(posting, url)
  }
  if (JOBS_PATH.test(url.pathname)) {
    const postings = await fetchPostings()
    return postings && jobsPage(postings)
  }
  return null
}

export const createHandler = (headersFile: string) => {
  const pageHeaders = headersFor(headersFile, ALL_PAGES)
  return {
    fetch: async (request: Request, env: Env) => {
      const url = new URL(request.url)
      if (request.method !== 'GET') return env.ASSETS.fetch(request)
      const [shell, content] = await Promise.all([env.ASSETS.fetch(new URL(SHELL_PATH, url).href), pageContent(url)])
      if (!shell.ok) return shell
      const headers = new Headers(shell.headers)
      for (const [name, value] of pageHeaders) headers.set(name, value)
      headers.set('Content-Type', HTML_TYPE)
      headers.delete('Content-Length')
      headers.delete('ETag')
      const html = await shell.text()
      return new Response(content ? withContent(html, content) : html, { status: shell.status, headers })
    },
  }
}
