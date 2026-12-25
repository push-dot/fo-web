import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_ROUTES } from './routes'
import { createHandler, type Env } from './handler'

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

const handler = createHandler(read('public/_headers'), (path, _, list) => `<template>first ${path}${list ? ' jobs' : ''}</template>`)

const P = 'https://personal.push.devcyjoon.tech'
const C = 'https://company.push.devcyjoon.tech'
const MAIN = 'https://push.devcyjoon.tech'
const ID = '11111111-1111-4111-8111-111111111111'

const posting = { id: ID, title: '개발자', company: '푸시랩', location: '서울', imageUrl: null, description: '소개', requirements: [], employmentType: 'full_time', deadline: null, createdAt: '2026-11-01T00:00:00Z', status: 'OPEN', closedAt: null }

const env: Env = {
  ASSETS: {
    fetch: async (input) => {
      const path = new URL(typeof input === 'string' ? input : input.url).pathname
      const file = path === '/robots.txt' ? 'public/robots.txt' : path === '/sitemap.xml' ? 'public/sitemap.xml' : 'index.html'
      return new Response(read(file), { headers: { 'Content-Type': 'text/html' } })
    },
  },
}

const get = async (address: string, agent = '') => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(url.includes('postings?') ? { data: [posting], page: { hasMore: false, total: 1 } } : { data: posting })))
  const response = await handler.fetch(new Request(address, { headers: agent ? { 'User-Agent': agent } : {} }), env)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const text = new TextDecoder().decode(response.headers.get('Content-Encoding') === 'gzip' ? gunzipSync(bytes) : bytes)
  return { status: response.status, to: response.headers.get('Location'), text }
}

afterEach(() => vi.unstubAllGlobals())

describe('the server part on the two hosts', () => {
  it('answers 302 to the other side with the query, and never twice', async () => {
    for (const host of [P, C])
      for (const { path } of APP_ROUTES)
        for (const query of ['', '?accountType=EMPLOYER', '?accountType=PERSONAL', '?tab=company', '?tab=documents']) {
          const first = await get(`${host}${path.replace(/:[^/]+/g, ID)}${query}`)
          if (first.status !== 302) continue
          if (first.to!.startsWith(MAIN + '/')) continue
          expect([first.to, (await get(first.to!)).status]).not.toEqual([first.to, 302])
        }
    expect(await get(`${P}/employer/postings?tab=x`)).toMatchObject({ status: 302, to: `${C}/employer/postings?tab=x` })
    expect(await get(`${C}/applications/${ID}`)).toMatchObject({ status: 302, to: `${P}/applications/${ID}` })
    expect(await get(`${C}/terms/1.1`)).toMatchObject({ status: 302, to: `${MAIN}/terms/1.1` })
    expect(await get(`${P}/invite/abc`)).toMatchObject({ status: 302, to: `${MAIN}/invite/abc` })
    expect((await get(`${MAIN}/employer/postings`)).status).toBe(200)
  })

  it('serves a start page of its own, with no first page that sells the app', async () => {
    const personal = await get(`${P}/`, 'Googlebot')
    const company = await get(`${C}/`)
    for (const { status, text } of [personal, company]) {
      expect(status).toBe(200)
      expect(text).not.toContain('Push Bot')
    }
    expect(company.text).not.toContain('<template>')
    expect((await get(`${P}/`)).text).toContain('<template>first / jobs</template>')
    expect((await get(`${P}/jobs`)).text).toContain('<template>first /jobs jobs</template>')
    for (const address of [`${P}/jobs?sort=latest`, `${P}/?theme=dark`, `${C}/jobs`, `${MAIN}/jobs`]) expect((await get(address)).text).not.toContain('<template>')
    expect(personal.text).toContain(`<link rel="canonical" href="${P}/jobs" />`)
    expect(personal.text).toContain(`href="/postings/${ID}"`)
    expect(company.text).toContain(`<link rel="canonical" href="${C}/" />`)
    expect((await get(`${MAIN}/`)).text).toContain('<template>first /</template>')
  })

  it('names personal for a posting on both, and lists only its own pages', async () => {
    for (const host of [P, C]) {
      const { text } = await get(`${host}/postings/${ID}`, 'Googlebot')
      expect(text).toContain(`<link rel="canonical" href="${P}/postings/${ID}" />`)
      expect(text).toContain(`<meta property="og:url" content="${P}/postings/${ID}" />`)
      expect(text).toContain(`"url":"${P}/postings/${ID}"`)
      expect((await get(`${host}/robots.txt`)).text).toContain(`Sitemap: ${host}/sitemap.xml`)
    }
    const own = (await get(`${P}/sitemap.xml`)).text
    expect(own).toContain(`<loc>${P}/jobs</loc>`)
    expect(own).toContain(`<loc>${P}/postings/${ID}</loc>`)
    expect(own).not.toContain('/terms')
    const company = (await get(`${C}/sitemap.xml`)).text
    expect(company).toContain('<urlset')
    expect(company).not.toContain('<loc>')
    expect((await get(`${C}/`)).text).toContain('<meta name="robots" content="noindex" />')
    expect((await get(`${MAIN}/robots.txt`)).text).toContain(`Sitemap: ${MAIN}/sitemap.xml`)
    expect((await get(`${MAIN}/sitemap.xml`)).text).toContain(`<loc>${MAIN}/terms</loc>`)
  })
})
