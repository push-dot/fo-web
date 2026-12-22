import { ROUTE_HANDLE } from '../src/app/constants'
import { isPostingClosed, postingMeta, postingPageMeta } from '../src/features/postings/utils/posting-meta'
import { SITE_ORIGIN } from '../src/shared/seo/constants'
import type { PageMeta } from '../src/shared/seo/page-meta'
import { NOT_FOUND } from './constants'
import { escapeHtml, type PageContent } from './html'
import type { PostingDetail, PostingSummary } from './postings'

const postingLine = ({ company, location }: PostingSummary) => [company, location].filter(Boolean).join(' · ')

export const postingPage = (posting: PostingDetail, now = Date.now()): PageContent => ({
  meta: postingMeta(posting, now),
  body: [
    '<article>',
    `<h1>${escapeHtml(posting.title)}</h1>`,
    `<p>${escapeHtml(postingLine(posting))}</p>`,
    `<p>${escapeHtml(posting.description)}</p>`,
    posting.requirements.length ? `<ul>${posting.requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '',
    '</article>',
  ].join(''),
})

export const missingPostingPage = (path: string): PageContent => ({
  status: NOT_FOUND,
  meta: { ...postingPageMeta({ failed: true }), path },
  body: '',
})

export const routePage = (meta: PageMeta, path: string, status?: number): PageContent => ({
  status,
  meta: { ...meta, path: meta.path ?? path },
  body: '',
})

export const jobsPage = (postings: PostingSummary[], path: string): PageContent => ({
  meta: { ...ROUTE_HANDLE.jobs.meta, path },
  body: postings.length
    ? [
        `<h1>${escapeHtml(ROUTE_HANDLE.jobs.meta.title)}</h1>`,
        '<ul>',
        ...postings.map(
          (posting) =>
            `<li><a href="/postings/${encodeURIComponent(posting.id)}">${escapeHtml(posting.title)}</a> ${escapeHtml(postingLine(posting))}</li>`,
        ),
        '</ul>',
      ].join('')
    : '',
})

export const withPostingUrls = (sitemap: string, postings: PostingSummary[], now = Date.now()) => {
  const urls = postings
    .filter((posting) => !isPostingClosed(posting, now))
    .map((posting) => `  <url><loc>${escapeHtml(`${SITE_ORIGIN}/postings/${encodeURIComponent(posting.id)}`)}</loc></url>`)
  return urls.length ? sitemap.replace('</urlset>', () => `${urls.join('\n')}\n</urlset>`) : sitemap
}
