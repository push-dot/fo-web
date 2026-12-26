import { LEGAL_OPERATOR, businessLines } from '@push/shared'
import { ROUTE_HANDLE } from '@web/core/routes/constants'
import { LANDING_FAQS, LANDING_FAQ_TITLE, LANDING_FEATURES, LANDING_HERO } from '../../src/pages/home/landing-texts'
import { HERO_SHOT_NAME, HERO_SHOT_SIZES, shotSrcSet } from '../../src/pages/home/shot-sources'
import { isPostingClosed, postingMeta, postingPageMeta } from '@web/features/postings/utils/posting-meta'
import { SITE_ORIGIN } from '@web/core/seo/constants'
import type { PageMeta } from '@web/core/seo/page-meta'
import { API_BASE_URL, HOME_INTRO, HOME_LINKS, INVITE_PREFIX, NOT_FOUND, UNSHOWABLE_PICTURE } from './constants'
import { escapeHtml, type PageContent } from './html'
import type { PostingDetail, PostingSummary } from './postings'

const postingLine = ({ company, location }: PostingSummary) => [company, location].filter(Boolean).join(' · ')

const sharePicture = ({ imageUrl, isSample }: PostingDetail): Partial<PageMeta> =>
  imageUrl && !isSample && !UNSHOWABLE_PICTURE.test(imageUrl)
    ? { image: new URL(imageUrl, API_BASE_URL).href, card: 'summary_large_image' }
    : {}

export const postingPage = (posting: PostingDetail, now = Date.now()): PageContent => ({
  meta: { ...postingMeta(posting, now), ...sharePicture(posting) },
  body: [
    '<article>',
    `<h1>${escapeHtml(posting.title)}</h1>`,
    `<p>${escapeHtml(postingLine(posting))}</p>`,
    `<p>${escapeHtml(posting.description)}</p>`,
    posting.requirements.length ? `<ul>${posting.requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '',
    '</article>',
  ].join(''),
})

export const missingPostingPage = (path: string, closed = false): PageContent => ({
  status: NOT_FOUND,
  meta: { ...postingPageMeta({ failed: true, closed }), path },
  body: '',
})

export const routePage = (meta: PageMeta, path: string, status?: number): PageContent => ({
  status,
  meta: { ...meta, path: meta.path ?? path },
  body: '',
})

const HERO_PRELOAD = `<link rel="preload" as="image" imagesrcset="${shotSrcSet(HERO_SHOT_NAME)}" imagesizes="${HERO_SHOT_SIZES}" fetchpriority="high" />`

const link = ({ to, label }: { to: string; label: string }) => `<a href="${escapeHtml(to)}">${escapeHtml(label)}</a>`

const homeBody = () =>
  [
    `<h1>${escapeHtml(LANDING_HERO.title)}</h1>`,
    `<p>${escapeHtml(HOME_INTRO)}</p>`,
    `<p>${escapeHtml(LANDING_HERO.tagline)}</p>`,
    `<p>${escapeHtml(LANDING_HERO.body)}</p>`,
    ...LANDING_FEATURES.map(({ title, body }) => `<h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>`),
    `<h2>${escapeHtml(LANDING_FAQ_TITLE)}</h2>`,
    ...LANDING_FAQS.map(
      (faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>${faq.link ? `<p>${link(faq.link)}</p>` : ''}`,
    ),
    `<ul>${HOME_LINKS.map((item) => `<li>${link(item)}</li>`).join('')}</ul>`,
    `<ul>${businessLines(LEGAL_OPERATOR).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`,
  ].join('')

export const homePage = (path: string): PageContent => ({
  ...routePage(ROUTE_HANDLE.home.meta, path),
  body: homeBody(),
  keepNoscript: true,
  head: HERO_PRELOAD,
})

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
