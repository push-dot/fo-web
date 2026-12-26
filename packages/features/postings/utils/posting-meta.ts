import type { PostingDetail } from '@push/api-client'
import { DESCRIPTION_LIMIT, LOADING_TITLE, SITE_ORIGIN } from '@web/core/seo/constants'
import type { PageMeta } from '@web/core/seo/page-meta'
import { EMPLOYMENT_SCHEMA_TYPE, KST_END_OF_DAY, POSTING_CLOSED_TITLE, POSTING_MISSING_TITLE, REMOTE_LOCATION } from '../constants'
import { statusOf } from './posting-view'
import { isDeadlinePassed } from '@web/core/utils/format'

type PostingMetaSource = Pick<
  PostingDetail,
  'id' | 'title' | 'company' | 'location' | 'description' | 'employmentType' | 'deadline' | 'createdAt' | 'status' | 'closedAt' | 'isSample'
>

const summarize = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > DESCRIPTION_LIMIT ? `${flat.slice(0, DESCRIPTION_LIMIT - 1)}…` : flat
}

const deadlineAt = (deadline: string) => (/^\d{4}-\d{2}-\d{2}$/.test(deadline) ? `${deadline}${KST_END_OF_DAY}` : deadline)

export const isPostingClosed = (posting: Pick<PostingMetaSource, 'status' | 'closedAt' | 'deadline'>, now = Date.now()) =>
  statusOf(posting) !== 'OPEN' || isDeadlinePassed(posting.deadline, new Date(now))

const locationFields = (location: string) => {
  if (!REMOTE_LOCATION.test(location)) {
    return { jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: location, addressCountry: 'KR' } } }
  }
  const place = location.replace(new RegExp(REMOTE_LOCATION.source, 'gi'), '').replace(/[\s/·,()]+/g, ' ').trim()
  return {
    jobLocationType: 'TELECOMMUTE',
    applicantLocationRequirements: { '@type': 'Country', name: 'KR' },
    ...(place ? { jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: place, addressCountry: 'KR' } } } : {}),
  }
}

export const postingMeta = (posting: PostingMetaSource, now = Date.now()): PageMeta => {
  const unlisted = posting.isSample === true || isPostingClosed(posting, now)
  return {
    title: `${posting.company} ${posting.title}`,
    description: summarize(`${posting.company} · ${posting.location}. ${posting.description}`),
    path: `/postings/${posting.id}`,
    noindex: unlisted,
    ...(unlisted
      ? {}
      : {
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'JobPosting',
            title: posting.title,
            description: posting.description,
            datePosted: posting.createdAt,
            ...(posting.deadline ? { validThrough: deadlineAt(posting.deadline) } : {}),
            employmentType: EMPLOYMENT_SCHEMA_TYPE[posting.employmentType],
            hiringOrganization: { '@type': 'Organization', name: posting.company },
            ...locationFields(posting.location),
            url: `${SITE_ORIGIN}/postings/${posting.id}`,
          },
        }),
  }
}

export const postingPageMeta = (state: { posting?: PostingMetaSource; failed: boolean; closed?: boolean }, now = Date.now()): PageMeta => {
  if (state.posting) return postingMeta(state.posting, now)
  if (!state.failed) return { title: LOADING_TITLE }
  return { title: state.closed ? POSTING_CLOSED_TITLE : POSTING_MISSING_TITLE, noindex: true }
}
