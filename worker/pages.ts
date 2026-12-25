import { ROUTE_HANDLE } from '../src/app/constants'
import { HERO_SHOT_NAME, HERO_SHOT_SIZES, shotSrcSet } from '../src/pages/home/shot-sources'
import { isPostingClosed, postingMeta, postingPageMeta } from '../src/features/postings/utils/posting-meta'
import { SITE_ORIGIN } from '../src/shared/seo/constants'
import type { PageMeta } from '../src/shared/seo/page-meta'
import { INVITE_PREFIX, NOT_FOUND } from './constants'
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

const HERO_PRELOAD = `<link rel="preload" as="image" imagesrcset="${shotSrcSet(HERO_SHOT_NAME)}" imagesizes="${HERO_SHOT_SIZES}" fetchpriority="high" />`

export const homePage = (path: string): PageContent => ({ ...routePage(ROUTE_HANDLE.home.meta, path), head: HERO_PRELOAD })

export const INVITE_META: PageMeta = {
  title: '초대받았어요',
  absoluteTitle: true,
  description: 'Push Bot은 취업 준비를 맡기는 AI 비서예요.',
  image: '/icon-512.png',
  imageWidth: 512,
  imageHeight: 512,
  noindex: true,
  path: '/',
}

export const invitePage = (): PageContent => ({ meta: INVITE_META, body: '' })

export const isInvitePath = (pathname: string) =>
  pathname === INVITE_PREFIX || pathname.startsWith(`${INVITE_PREFIX}/`)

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
    .filter((posting) => posting.isSample !== true && !isPostingClosed(posting, now))
    .map((posting) => `  <url><loc>${escapeHtml(`${SITE_ORIGIN}/postings/${encodeURIComponent(posting.id)}`)}</loc></url>`)
  return urls.length ? sitemap.replace('</urlset>', () => `${urls.join('\n')}\n</urlset>`) : sitemap
}
