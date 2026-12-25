import { APPLICATION_PAGE_OFFERED } from '../src/shared/config/application-page'
import { OLDER_LEGAL_HANDLE, ROUTE_HANDLE } from '../src/app/constants'
import { LEGAL_VERSION } from '@push/shared'
import { LEGAL_VERSION_11, LEGAL_VERSION_14 } from '../src/shared/api/legal-versions'
import type { PageMeta } from '../src/shared/seo/page-meta'

export type RouteKind = 'posting' | 'jobs' | 'static'

export type AppRoute = { path: string; kind: RouteKind; meta: PageMeta | null }

const route = (path: string, handle: { meta: PageMeta } | null, kind: RouteKind = 'static'): AppRoute => ({
  path,
  kind,
  meta: handle?.meta ?? null,
})

export const APP_ROUTES: AppRoute[] = [
  route('/', ROUTE_HANDLE.home),
  route('/jobs', ROUTE_HANDLE.jobs, 'jobs'),
  route('/search', ROUTE_HANDLE.search),
  route('/login', ROUTE_HANDLE.login),
  route('/signup', ROUTE_HANDLE.signup),
  route('/auth/callback', ROUTE_HANDLE.authCallback),
  route('/auth/verify', ROUTE_HANDLE.authVerify),
  route('/auth/reset', ROUTE_HANDLE.authReset),
  route('/invite', null),
  route('/invite/:code', null),
  route('/invites/:token', ROUTE_HANDLE.invite),
  route('/postings', null),
  route('/postings/:id', null, 'posting'),
  route('/terms', ROUTE_HANDLE.terms),
  route('/paid-terms', ROUTE_HANDLE.paidTerms),
  route('/privacy', ROUTE_HANDLE.privacy),
  route('/support', ROUTE_HANDLE.support),
  route('/privacy-consent', ROUTE_HANDLE.privacyConsent),
  route('/marketing-consent', ROUTE_HANDLE.marketingConsent),
  route(`/terms/${LEGAL_VERSION_11}`, OLDER_LEGAL_HANDLE.terms11),
  route(`/privacy/${LEGAL_VERSION_11}`, OLDER_LEGAL_HANDLE.privacy11),
  route(`/terms/${LEGAL_VERSION}`, OLDER_LEGAL_HANDLE.terms13),
  route(`/privacy/${LEGAL_VERSION}`, OLDER_LEGAL_HANDLE.privacy13),
  route(`/privacy-consent/${LEGAL_VERSION}`, OLDER_LEGAL_HANDLE.privacyConsent13),
  route(`/marketing-consent/${LEGAL_VERSION}`, OLDER_LEGAL_HANDLE.marketingConsent13),
  route(`/paid-terms/${LEGAL_VERSION}`, ROUTE_HANDLE.paidTerms),
  route(`/terms/${LEGAL_VERSION_14}`, ROUTE_HANDLE.terms),
  route(`/privacy/${LEGAL_VERSION_14}`, ROUTE_HANDLE.privacy),
  route(`/privacy-consent/${LEGAL_VERSION_14}`, ROUTE_HANDLE.privacyConsent),
  route(`/marketing-consent/${LEGAL_VERSION_14}`, ROUTE_HANDLE.marketingConsent),
  route('/profiles/:id', ROUTE_HANDLE.profile),
  route('/hub', ROUTE_HANDLE.hub),
  route('/social', ROUTE_HANDLE.social),
  route('/posts/:id', ROUTE_HANDLE.post),
  route('/me', ROUTE_HANDLE.my),
  ...(APPLICATION_PAGE_OFFERED ? [route('/applications/:id', ROUTE_HANDLE.application)] : []),
  route('/offers', ROUTE_HANDLE.offers),
  route('/offers/:id', ROUTE_HANDLE.offer),
  route('/notifications', ROUTE_HANDLE.notifications),
  route('/settings', ROUTE_HANDLE.settings),
  route('/settings/blocked', ROUTE_HANDLE.blocked),
  route('/employer/verify', ROUTE_HANDLE.employerVerify),
  route('/employer/postings', ROUTE_HANDLE.employerPostings),
  route('/employer/postings/new', ROUTE_HANDLE.employerPostingNew),
  route('/employer/postings/:id/edit', ROUTE_HANDLE.employerPostingEdit),
  route('/employer/postings/:id/applicants', ROUTE_HANDLE.employerApplicants),
  route('/employer/postings/:id/applicants/:applicationId', ROUTE_HANDLE.employerApplicant),
  route('/employer/chat', ROUTE_HANDLE.employerChat),
  route('/employer/chat/new', ROUTE_HANDLE.employerChatNew),
  route('/employer/chat/:id', ROUTE_HANDLE.employerChatThread),
  route('/employer/members', ROUTE_HANDLE.employerMembers),
  route('/employer/plans', ROUTE_HANDLE.employerPlans),
]

export const NOT_FOUND_META: PageMeta = ROUTE_HANDLE.notFound.meta

const pattern = (path: string) =>
  new RegExp(`^${path.replace(/:[^/]+/g, '([^/]+)').replace(/\./g, '\\.')}/*$`, 'i')

const decode = (segment: string) => {
  try {
    return [decodeURIComponent(segment)]
  } catch {
    return []
  }
}

const MATCHERS = APP_ROUTES.map((appRoute) => ({ appRoute, pattern: pattern(appRoute.path) }))

export const matchRoute = (pathname: string) => {
  for (const { appRoute, pattern: matcher } of MATCHERS) {
    const found = matcher.exec(pathname)
    if (!found) continue
    const segments = found.slice(1)
    const params = segments.flatMap(decode)
    if (params.length !== segments.length) return null
    const values = [...segments]
    return { route: appRoute, params, path: appRoute.path.replace(/:[^/]+/g, () => values.shift() ?? '') }
  }
  return null
}
