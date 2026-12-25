import { describe, expect, it } from 'vitest'
import { jsonLdText } from '../../../shared/seo/json-ld'
import { isPostingClosed, postingMeta, postingPageMeta } from './posting-meta'

const NOW = Date.parse('2026-12-10T03:00:00+09:00')

const posting = {
  id: 'p1',
  title: '프론트엔드 개발자',
  company: '푸시',
  location: '서울',
  description: '업무 '.repeat(100),
  employmentType: 'full_time',
  deadline: '2026-12-31',
  createdAt: '2026-12-01',
  status: 'OPEN',
} as const

describe('postingMeta', () => {
  it('titles the page after the company and posting, with a trimmed description', () => {
    const meta = postingMeta(posting, NOW)
    expect(meta.title).toBe('푸시 프론트엔드 개발자')
    expect(meta.path).toBe('/postings/p1')
    expect(meta.description!.length).toBeLessThanOrEqual(150)
    expect(meta.noindex).toBe(false)
  })

  it('describes an open posting as JobPosting that stays valid through the end of the deadline day in Korea', () => {
    expect(postingMeta(posting, NOW).jsonLd).toMatchObject({
      '@type': 'JobPosting',
      employmentType: 'FULL_TIME',
      validThrough: '2026-12-31T23:59:59+09:00',
      hiringOrganization: { name: '푸시' },
      jobLocation: { address: { addressLocality: '서울' } },
    })
  })

  it.each([
    ['status CLOSED', { status: 'CLOSED' as const }],
    ['closedAt without status', { status: undefined, closedAt: '2026-09-30T00:00:00Z' }],
    ['a deadline that has passed on an OPEN posting', { deadline: '2026-12-09' }],
    ['a draft', { status: 'DRAFT' as const }],
  ])('hides %s from search and drops its JSON-LD', (_, change) => {
    const meta = postingMeta({ ...posting, ...change }, NOW)
    expect(meta.noindex).toBe(true)
    expect(meta.jsonLd).toBeUndefined()
  })

  it('hides a sample posting from search and drops its JSON-LD', () => {
    const meta = postingMeta({ ...posting, isSample: true }, NOW)
    expect(meta.noindex).toBe(true)
    expect(meta.jsonLd).toBeUndefined()
  })

  it('treats a posting marked as not a sample as real', () => {
    const meta = postingMeta({ ...posting, isSample: false }, NOW)
    expect(meta.noindex).toBe(false)
    expect(meta.jsonLd).toMatchObject({ '@type': 'JobPosting' })
  })

  it('still counts the deadline day itself as open', () => {
    expect(isPostingClosed({ ...posting, deadline: '2026-12-10' }, NOW)).toBe(false)
  })

  it('marks remote work as telecommute instead of a place called remote', () => {
    const { jsonLd } = postingMeta({ ...posting, location: '원격' }, NOW)
    expect(jsonLd).toMatchObject({ jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: { name: 'KR' } })
    expect(jsonLd).not.toHaveProperty('jobLocation')
    expect(postingMeta({ ...posting, location: '서울 / 원격' }, NOW).jsonLd).toMatchObject({
      jobLocationType: 'TELECOMMUTE',
      jobLocation: { address: { addressLocality: '서울' } },
    })
  })

  it('gives the worker a script-safe JSON-LD string from the same data', () => {
    const text = jsonLdText(postingMeta({ ...posting, description: '</script>' }, NOW).jsonLd!)
    expect(text).not.toContain('<')
    expect(JSON.parse(text).description).toBe('</script>')
  })
})

describe('postingPageMeta', () => {
  it('shows a plain title while loading, never the previous page', () => {
    expect(postingPageMeta({ failed: false }, NOW)).toEqual({ title: '채용 공고' })
  })

  it('hides a missing or failed posting from search', () => {
    expect(postingPageMeta({ failed: true }, NOW)).toEqual({ title: '공고를 찾을 수 없어요', noindex: true })
  })

  it('uses the posting once it loads', () => {
    expect(postingPageMeta({ posting, failed: false }, NOW).title).toBe('푸시 프론트엔드 개발자')
  })
})
