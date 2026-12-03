import type { PostingDetail } from '@push/api-client'
import { DESCRIPTION_LIMIT, EMPLOYMENT_SCHEMA_TYPE, SITE_ORIGIN } from './constants'
import type { PageMeta } from './page-meta'

type PostingMetaSource = Pick<
  PostingDetail,
  'id' | 'title' | 'company' | 'location' | 'description' | 'employmentType' | 'deadline' | 'createdAt' | 'status'
>

const summarize = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > DESCRIPTION_LIMIT ? `${flat.slice(0, DESCRIPTION_LIMIT - 1)}…` : flat
}

export const postingMeta = (posting: PostingMetaSource): PageMeta => ({
  title: `${posting.company} ${posting.title}`,
  description: summarize(`${posting.company} · ${posting.location}. ${posting.description}`),
  path: `/postings/${posting.id}`,
  noindex: posting.status === 'CLOSED',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: posting.title,
    description: posting.description,
    datePosted: posting.createdAt,
    ...(posting.deadline ? { validThrough: posting.deadline } : {}),
    employmentType: EMPLOYMENT_SCHEMA_TYPE[posting.employmentType],
    hiringOrganization: { '@type': 'Organization', name: posting.company },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: posting.location, addressCountry: 'KR' } },
    url: `${SITE_ORIGIN}/postings/${posting.id}`,
  },
})
