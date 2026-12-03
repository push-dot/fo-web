// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { SITE_ORIGIN } from './constants'
import { applyPageMeta, pageTitle } from './page-meta'
import { postingMeta } from './posting-meta'

const content = (selector: string) => document.head.querySelector(selector)?.getAttribute('content')

describe('applyPageMeta', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    document.title = ''
  })

  it('writes title, description, canonical, Open Graph and Twitter tags for the page', () => {
    applyPageMeta(document, { title: '채용 공고', description: '공고를 모아 봐요.', path: '/jobs' })
    expect(document.title).toBe('채용 공고 · Push')
    expect(content('meta[name="description"]')).toBe('공고를 모아 봐요.')
    expect(content('meta[property="og:title"]')).toBe('채용 공고 · Push')
    expect(content('meta[property="og:url"]')).toBe(`${SITE_ORIGIN}/jobs`)
    expect(content('meta[name="twitter:description"]')).toBe('공고를 모아 봐요.')
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SITE_ORIGIN}/jobs`)
  })

  it('updates tags in place on the next page instead of adding duplicates', () => {
    applyPageMeta(document, { title: '채용 공고', path: '/jobs' })
    applyPageMeta(document, { title: '이용약관', path: '/terms' })
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1)
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1)
    expect(document.title).toBe('이용약관 · Push')
  })

  it('adds noindex only for pages that ask and removes it afterwards', () => {
    applyPageMeta(document, { title: '없는 페이지', noindex: true })
    expect(content('meta[name="robots"]')).toBe('noindex')
    applyPageMeta(document, { title: '채용 공고' })
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })

  it('shows the bare site name without a title', () => {
    expect(pageTitle()).toBe('Push')
  })

  it('escapes < in JSON-LD so posting text cannot close the script tag', () => {
    applyPageMeta(document, { jsonLd: { description: '</script><b>' } })
    const script = document.getElementById('push-json-ld')!
    expect(script.textContent).not.toContain('<')
    expect(JSON.parse(script.textContent!).description).toBe('</script><b>')
    applyPageMeta(document, {})
    expect(document.getElementById('push-json-ld')).toBeNull()
  })
})

describe('postingMeta', () => {
  const posting = {
    id: 'p1',
    title: '프론트엔드 개발자',
    company: '푸시',
    location: '서울',
    description: `${'업무 '.repeat(100)}`,
    employmentType: 'full_time',
    deadline: '2026-12-31',
    createdAt: '2026-12-01',
    status: 'OPEN',
  } as const

  it('titles the page after the company and posting, with a trimmed description', () => {
    const meta = postingMeta(posting)
    expect(meta.title).toBe('푸시 프론트엔드 개발자')
    expect(meta.path).toBe('/postings/p1')
    expect(meta.description!.length).toBeLessThanOrEqual(150)
    expect(meta.noindex).toBe(false)
  })

  it('describes the posting as schema.org JobPosting', () => {
    expect(postingMeta(posting).jsonLd).toMatchObject({
      '@type': 'JobPosting',
      employmentType: 'FULL_TIME',
      validThrough: '2026-12-31',
      hiringOrganization: { name: '푸시' },
    })
  })

  it('keeps closed postings out of search results', () => {
    expect(postingMeta({ ...posting, status: 'CLOSED' }).noindex).toBe(true)
  })
})
