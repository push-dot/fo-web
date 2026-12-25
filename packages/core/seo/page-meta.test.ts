// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { SITE_ORIGIN } from './constants'
import { jsonLdText } from './json-ld'
import { applyPageMeta, pageTitle } from './page-meta'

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

  it('keeps an absolute landing title and uses a page share image when given one', () => {
    applyPageMeta(document, {
      title: 'Push Bot — 취업 준비를 맡기는 AI 비서',
      absoluteTitle: true,
      image: '/images/push-bot/shot-home-v2-660.webp',
      path: '/',
    })
    expect(document.title).toBe('Push Bot — 취업 준비를 맡기는 AI 비서')
    expect(content('meta[property="og:title"]')).toBe('Push Bot — 취업 준비를 맡기는 AI 비서')
    expect(content('meta[property="og:image"]')).toBe(`${SITE_ORIGIN}/images/push-bot/shot-home-v2-660.webp`)
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SITE_ORIGIN}/`)
  })

  it('escapes < in JSON-LD so posting text cannot close the script tag', () => {
    applyPageMeta(document, { jsonLd: { description: '</script><b>' } })
    const script = document.getElementById('push-json-ld')!
    expect(script.textContent).not.toContain('<')
    expect(JSON.parse(script.textContent!).description).toBe('</script><b>')
    applyPageMeta(document, {})
    expect(document.getElementById('push-json-ld')).toBeNull()
  })

  it('serializes JSON-LD without a raw < so server HTML cannot be broken out of either', () => {
    expect(jsonLdText({ a: '</script><!--' })).not.toContain('<')
  })
})
