import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToString } from 'react-dom/server'
import { Route, Routes, StaticRouter } from 'react-router-dom'
import HomePage from '../pages/home/home-page'
import JobsPage from '@web/pages/jobs/jobs-page'
import PostingPage from '@web/pages/posting/posting-page'
import { cookieSession } from '@web/core/session/cookie-session'
import { FIRST_VIEW_DATA_ID, FIRST_VIEW_ID, FIRST_VIEW_SCRIPT, FIRST_VIEW_TEMPLATE_ID } from '@web/core/config/first-view'
import { jsonLdText } from '@web/core/seo/json-ld'
import Shell from '@web/shell/shell'

const holdLazyPictures = (markup: string) =>
  markup.replace(/<img\b[^>]*loading="lazy"[^>]*>/g, (tag) =>
    tag.replace(/ (?:srcset|src)="[^"]*"/gi, '').replace(/ width="(\d+)" height="(\d+)"/, ' width="$1" height="$2" style="aspect-ratio:$1/$2"'),
  )

const renderFirstView = (path: string, posting?: { id: string }, list?: object) => {
  if (cookieSession) return ''
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
  if (posting) client.setQueryData(['posting', posting.id], posting)
  const pages = list ? { pages: [list], pageParams: [null] } : undefined
  if (pages) client.setQueryData(['postings', ''], pages)
  const markup = renderToString(
    <QueryClientProvider client={client}>
      <StaticRouter location={path}>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/" element={list ? <JobsPage /> : <HomePage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/postings/:id" element={<PostingPage />} />
          </Route>
        </Routes>
      </StaticRouter>
    </QueryClientProvider>,
  )
  const seed = posting ?? pages
  const data = seed ? `<script type="application/json" id="${FIRST_VIEW_DATA_ID}">${jsonLdText(seed as Record<string, unknown>)}</script>` : ''
  return `${data}<template id="${FIRST_VIEW_TEMPLATE_ID}"><div id="${FIRST_VIEW_ID}">${holdLazyPictures(markup)}</div></template><script src="${FIRST_VIEW_SCRIPT}"></script>`
}

export default renderFirstView
