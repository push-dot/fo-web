// @vitest-environment happy-dom
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, describe, expect, it } from 'vitest'
import { appRoutes } from '../../src/app/router'
import { OLDER_LEGAL_HANDLE, ROUTE_HANDLE } from '@web/core/routes/constants'
import { SITE_ORIGIN } from '@web/core/seo'
import ScrollRoot from './scroll-root'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const visit = async (path: string, handle: unknown) => {
  const router = createMemoryRouter(
    [{ element: <ScrollRoot />, children: [{ path: '*', handle, element: <p>page</p> }] }],
    { initialEntries: [path] },
  )
  const root = createRoot(document.createElement('div'))
  await act(async () => root.render(<RouterProvider router={router} />))
  return root
}

describe('route meta', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    document.title = ''
  })

  it('sets the tab title and canonical for a public route', async () => {
    await visit('/jobs', ROUTE_HANDLE.jobs)
    expect(document.title).toBe('채용 공고 · Push')
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toMatch(/\/jobs$/)
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })

  it('gives the landing page its own title, share image and canonical', async () => {
    await visit('/', ROUTE_HANDLE.home)
    expect(document.title).toBe('Push Bot — 취업 준비를 맡기는 AI 비서')
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      `${SITE_ORIGIN}/share.png`,
    )
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SITE_ORIGIN}/`)
  })

  it('keeps an older legal version out of search under its own address', async () => {
    await visit('/terms/1.3', OLDER_LEGAL_HANDLE.terms13)
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SITE_ORIGIN}/terms/1.3`)
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
  })

  it('gives each legal document its own description', () => {
    const { terms, paidTerms, privacy, privacyConsent, marketingConsent } = ROUTE_HANDLE
    const lines = [terms, paidTerms, privacy, privacyConsent, marketingConsent].map((handle) => handle.meta.description)
    expect(new Set(lines).size).toBe(5)
    expect(lines.every(Boolean)).toBe(true)
  })

  it('marks the 404 page noindex', async () => {
    await visit('/nowhere', ROUTE_HANDLE.notFound)
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
  })

  it('gives every route a title so no page shows the bare site name by accident', () => {
    const titled = Object.values(ROUTE_HANDLE).every((handle) => handle.meta.title)
    expect(titled).toBe(true)
  })

  it('wires a handle onto every browser route and leaves pages that set their own meta in every state', () => {
    const routes = appRoutes(false)
    const walk = (list: typeof routes): typeof routes => list.flatMap((r) => [r, ...walk(r.children ?? [])])
    const leaves = walk(routes).filter((r) => r.path)
    const unlabeled = leaves.filter((r) => !r.handle).map((r) => r.path)
    expect(unlabeled.sort()).toEqual(['/postings', '/postings/:id', '/invite', '/invite/:code'].sort())
  })
})
