// @vitest-environment happy-dom
import type { RouteObject } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { appRoutes } from '../src/app/router'
import { LEGAL_VERSION_14 } from '../src/shared/api/legal-versions'
import { APP_ROUTES, matchRoute } from './routes'

const flatten = (routes: RouteObject[]): { path: string; meta: unknown }[] =>
  routes.flatMap((route) => [
    ...(route.path && route.path !== '*' ? [{ path: route.path, meta: (route.handle as { meta?: unknown } | undefined)?.meta ?? null }] : []),
    ...flatten(route.children ?? []),
  ])

describe('worker routes', () => {
  it('lists the same browser routes and page meta as the app router, apart from the released legal pages', () => {
    const released = (path: string) => path.endsWith(`/${LEGAL_VERSION_14}`)
    const fromRouter = flatten(appRoutes(false))
      .sort((a, b) => a.path.localeCompare(b.path))
      .map(({ path, meta }) => ({ path, meta: released(path) ? 'own' : meta }))
    const fromWorker = APP_ROUTES.map(({ path, meta }) => ({ path, meta: released(path) ? 'own' : meta })).sort((a, b) => a.path.localeCompare(b.path))

    expect(fromWorker).toEqual(fromRouter)
  })

  it('covers every WebView route', () => {
    for (const { path } of flatten(appRoutes(true))) expect(matchRoute(path.replace(/:[^/]+/g, 'x'))).not.toBeNull()
  })

  it('matches params and a trailing slash but not deeper paths', () => {
    expect(matchRoute('/postings/p1/')?.params).toEqual(['p1'])
    expect(matchRoute('/postings/p1/edit')).toBeNull()
    expect(matchRoute('/nope')).toBeNull()
  })

  it('matches like the app router: any letter case and repeated trailing slashes', () => {
    expect(matchRoute('/Jobs')?.path).toBe('/jobs')
    expect(matchRoute('/jobs//')?.path).toBe('/jobs')
    expect(matchRoute('/POSTINGS/AbC/')).toMatchObject({ path: '/postings/AbC', params: ['AbC'] })
  })

  it('treats a broken percent encoding as no match', () => {
    expect(matchRoute('/profiles/%ZZ')).toBeNull()
    expect(matchRoute('/profiles/%E3%85%8E')?.params).toEqual(['ㅎ'])
  })

  it('matches only the versioned legal pages this build has', () => {
    for (const path of ['/terms/1.1', '/privacy/1.1', '/terms/1.3', '/privacy/1.3', '/privacy-consent/1.3', '/marketing-consent/1.3', '/paid-terms/1.3']) {
      expect(matchRoute(path)?.path).toBe(path)
    }
    expect(matchRoute('/terms/1x3')).toBeNull()
    expect(matchRoute('/terms/9.9')).toBeNull()
  })
})
