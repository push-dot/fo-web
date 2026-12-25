import { Route } from 'react-router-dom'
import { ROUTE_HANDLE } from '@web/core/routes/constants'
import { page } from '@web/core/routes/page'

export const profile = page(() => import('./profile/profile-page'))

export const posting = async () => {
  const { default: PostingPage } = await import('./posting/posting-page')
  return { Component: PostingPage }
}

export const browserPosting = async () => {
  const [{ default: PostingPage }, { default: NotFoundPage }] = await Promise.all([import('./posting/posting-page'), import('./not-found/not-found-page')])
  return { Component: () => <PostingPage notFound={<NotFoundPage />} /> }
}

export const jobs = page(() => import('./jobs/jobs-page'))

export const sharedGuestRoutes = (
  <>
    <Route path="/jobs" handle={ROUTE_HANDLE.jobs} lazy={jobs} />
    <Route path="/search" handle={ROUTE_HANDLE.search} lazy={page(() => import('./search/search-page'))} />
    <Route path="/login" handle={ROUTE_HANDLE.login} lazy={page(() => import('./login/login-page'))} />
    <Route path="/signup" handle={ROUTE_HANDLE.signup} lazy={page(() => import('./login/signup-page'))} />
    <Route path="/auth/callback" handle={ROUTE_HANDLE.authCallback} lazy={page(() => import('./login/callback-page'))} />
    <Route path="/auth/verify" handle={ROUTE_HANDLE.authVerify} lazy={page(() => import('./login/verify-page'))} />
  </>
)

export const sharedSignedInRoutes = (
  <>
    <Route path="/profiles/:id" handle={ROUTE_HANDLE.profile} lazy={profile} />
    <Route path="/hub" handle={ROUTE_HANDLE.hub} lazy={page(() => import('./hub/hub-page'))} />
    <Route path="/social" handle={ROUTE_HANDLE.social} lazy={page(() => import('./social/social-page'))} />
    <Route path="/posts/:id" handle={ROUTE_HANDLE.post} lazy={page(() => import('./social/post-page'))} />
    <Route path="/me" handle={ROUTE_HANDLE.my} lazy={page(() => import('./my/my-page'))} />
    <Route path="/offers" handle={ROUTE_HANDLE.offers} lazy={page(() => import('./offers/offers-page'))} />
    <Route path="/offers/:id" handle={ROUTE_HANDLE.offer} lazy={page(() => import('./offers/offer-detail-page'))} />
    <Route path="/notifications" handle={ROUTE_HANDLE.notifications} lazy={page(() => import('./notifications/notifications-page'))} />
    <Route path="/settings" handle={ROUTE_HANDLE.settings} lazy={page(() => import('./settings/settings-page'))} />
    <Route path="/settings/blocked" handle={ROUTE_HANDLE.blocked} lazy={page(() => import('./settings/blocked-page'))} />
  </>
)

export const notFoundRoute = <Route path="*" handle={ROUTE_HANDLE.notFound} lazy={page(() => import('./not-found/not-found-page'))} />
