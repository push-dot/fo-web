import { API_BASE_URL, DESCRIPTION_LENGTH, JOBS_HEADING, JOBS_META, NOT_FOUND, SITE_NAME, SITE_ORIGIN } from './constants'
import { escapeHtml, type PageContent } from './html'
import type { PostingDetail, PostingSummary } from './postings'

const summarize = (text: string) => {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > DESCRIPTION_LENGTH ? `${line.slice(0, DESCRIPTION_LENGTH - 1)}…` : line
}

const imageUrl = (url: string | null) => {
  if (!url) return null
  try {
    const resolved = new URL(url, API_BASE_URL)
    return resolved.protocol === 'https:' || resolved.protocol === 'http:' ? resolved.href : null
  } catch {
    return null
  }
}

const postingLine = ({ company, location }: PostingSummary) => [company, location].filter(Boolean).join(' · ')

export const postingPage = (posting: PostingDetail): PageContent => ({
  meta: {
    title: `${posting.title} - ${posting.company} | ${SITE_NAME}`,
    description: summarize(posting.description) || postingLine(posting),
    url: `${SITE_ORIGIN}/postings/${encodeURIComponent(posting.id)}`,
    image: imageUrl(posting.imageUrl),
  },
  body: [
    '<article>',
    `<h1>${escapeHtml(posting.title)}</h1>`,
    `<p>${escapeHtml(postingLine(posting))}</p>`,
    `<p>${escapeHtml(posting.description)}</p>`,
    posting.requirements.length ? `<ul>${posting.requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '',
    '</article>',
  ].join(''),
})

export const missingPage: PageContent = { status: NOT_FOUND, meta: null, noindex: true, body: '' }

export const jobsPage = (postings: PostingSummary[]): PageContent => ({
  meta: { title: JOBS_META.title, description: JOBS_META.description, url: `${SITE_ORIGIN}${JOBS_META.path}`, image: null },
  body: postings.length
    ? [
        `<h1>${JOBS_HEADING}</h1>`,
        '<ul>',
        ...postings.map(
          (posting) =>
            `<li><a href="/postings/${encodeURIComponent(posting.id)}">${escapeHtml(posting.title)}</a> ${escapeHtml(postingLine(posting))}</li>`,
        ),
        '</ul>',
      ].join('')
    : '',
})
