import { useState, type ComponentType } from 'react'
import { Route, RouterProvider, createBrowserRouter, createRoutesFromElements } from 'react-router-dom'
import { LEGAL_VERSION } from '@push/shared'
import { LEGAL_VERSION_11, LEGAL_VERSION_14 } from '@web/core/api/legal-versions'
import { isWebView } from '@web/core/utils/bridge'
import type { LegalKind } from '../pages/legal/constants'
import { askPostingEarly } from '@web/shell/early-posting'
import RequireAuth from '@web/shell/require-auth'
import { APPLICATION_PAGE_OFFERED } from '@web/core/config/application-page'
import RouteError from '@web/shell/route-error'
import { currentSide } from '@web/core/config/side'
import WebViewNotFound from '@web/pages/not-found/web-view-not-found'
import ScrollRoot from '@web/shell/scroll-root'
import PostingsRedirect from '@web/shell/postings-redirect'
import { OLDER_LEGAL_HANDLE, ROUTE_HANDLE } from '@web/core/routes/constants'

type Loaded = Promise<{ default: ComponentType }>

const page = (load: () => Loaded) => async () => ({ Component: (await load()).default })

const profile = page(() => import('@web/pages/profile/profile-page'))

const posting = async () => {
  const { default: PostingPage } = await import('@web/pages/posting/posting-page')
  return { Component: PostingPage }
}

const browserPosting = async () => {
  const [{ default: PostingPage }, { default: NotFoundPage }] = await Promise.all([
    import('@web/pages/posting/posting-page'),
    import('@web/pages/not-found/not-found-page'),
  ])
  return { Component: () => <PostingPage notFound={<NotFoundPage />} /> }
}

const legal = (kind: LegalKind, version?: string) => async () => {
  const { default: LegalPage } = await import('../pages/legal/legal-page')
  return { Component: () => <LegalPage kind={kind} version={version} /> }
}

const releasedLegal = (kind: LegalKind, version: string) => async () => {
  const { default: ReleasedLegalPage } = await import('./released-legal-page')
  return { Component: () => <ReleasedLegalPage kind={kind} version={version} /> }
}

const leaveForOtherHost = async ({ request }: { request: Request }) => {
  const { hostMove } = await import('@web/core/config/hosts')
  const move = hostMove(new URL(request.url))
  if (!move) return null
  window.location.replace(move)
  return new Promise<never>(() => {})
}

const hostGate = () => (currentSide() ? { loader: leaveForOtherHost, shouldRevalidate: () => true } : {})

const START = {
  personal: { handle: { meta: { ...ROUTE_HANDLE.jobs.meta, path: '/jobs' } }, lazy: page(() => import('@web/pages/jobs/jobs-page')) },
  company: { handle: ROUTE_HANDLE.login, lazy: page(() => import('@web/app-company/company-start')) },
  both: { handle: ROUTE_HANDLE.home, lazy: page(() => import('../pages/home/home-page')) },
}

export const appRoutes = (webView: boolean) =>
  createRoutesFromElements(
    webView ? (
      <Route element={<ScrollRoot />} errorElement={<RouteError />}>
        <Route path="/postings/:id" lazy={posting} />
        <Route path="/profiles/:id" lazy={profile} />
        <Route path="*" element={<WebViewNotFound />} />
      </Route>
    ) : (
      <Route element={<ScrollRoot />} errorElement={<RouteError />} {...hostGate()}>
        <Route path="/postings" element={<PostingsRedirect />} />
        <Route path="/invite" lazy={page(() => import('../pages/invite/invite-page'))} />
        <Route path="/invite/:code" lazy={page(() => import('../pages/invite/invite-page'))} />
        <Route lazy={page(() => import('@web/shell/shell'))}>
          <Route path="/" {...START[currentSide() ?? 'both']} />
          <Route path="/jobs" handle={ROUTE_HANDLE.jobs} lazy={page(() => import('@web/pages/jobs/jobs-page'))} />
          <Route path="/search" handle={ROUTE_HANDLE.search} lazy={page(() => import('@web/pages/search/search-page'))} />
          <Route path="/login" handle={ROUTE_HANDLE.login} lazy={page(() => import('@web/pages/login/login-page'))} />
          <Route path="/signup" handle={ROUTE_HANDLE.signup} lazy={page(() => import('@web/pages/login/signup-page'))} />
          <Route path="/auth/callback" handle={ROUTE_HANDLE.authCallback} lazy={page(() => import('@web/pages/login/callback-page'))} />
          <Route path="/auth/verify" handle={ROUTE_HANDLE.authVerify} lazy={page(() => import('@web/pages/login/verify-page'))} />
          <Route path="/auth/reset" handle={ROUTE_HANDLE.authReset} lazy={page(() => import('@web/pages/login/reset-page'))} />
          <Route path="/invites/:token" handle={ROUTE_HANDLE.invite} lazy={page(() => import('@web/app-company/pages/employer/invite-page'))} />
          <Route path="/postings/:id" loader={askPostingEarly} lazy={browserPosting} />
          <Route path="/terms" handle={ROUTE_HANDLE.terms} lazy={legal('terms')} />
          <Route path="/privacy" handle={ROUTE_HANDLE.privacy} lazy={legal('privacy')} />
          <Route path="/paid-terms" handle={ROUTE_HANDLE.paidTerms} lazy={legal('paidTerms')} />
          <Route path="/support" handle={ROUTE_HANDLE.support} lazy={page(() => import('../pages/support/support-page'))} />
          <Route path="/privacy-consent" handle={ROUTE_HANDLE.privacyConsent} lazy={legal('privacyConsent')} />
          <Route path="/marketing-consent" handle={ROUTE_HANDLE.marketingConsent} lazy={legal('marketingConsent')} />
          <Route path={`/terms/${LEGAL_VERSION_11}`} handle={OLDER_LEGAL_HANDLE.terms11} lazy={legal('terms', LEGAL_VERSION_11)} />
          <Route path={`/privacy/${LEGAL_VERSION_11}`} handle={OLDER_LEGAL_HANDLE.privacy11} lazy={legal('privacy', LEGAL_VERSION_11)} />
          <Route path={`/terms/${LEGAL_VERSION}`} handle={OLDER_LEGAL_HANDLE.terms13} lazy={legal('terms', LEGAL_VERSION)} />
          <Route path={`/privacy/${LEGAL_VERSION}`} handle={OLDER_LEGAL_HANDLE.privacy13} lazy={legal('privacy', LEGAL_VERSION)} />
          <Route path={`/privacy-consent/${LEGAL_VERSION}`} handle={OLDER_LEGAL_HANDLE.privacyConsent13} lazy={legal('privacyConsent', LEGAL_VERSION)} />
          <Route path={`/marketing-consent/${LEGAL_VERSION}`} handle={OLDER_LEGAL_HANDLE.marketingConsent13} lazy={legal('marketingConsent', LEGAL_VERSION)} />
          <Route path={`/paid-terms/${LEGAL_VERSION}`} handle={ROUTE_HANDLE.paidTerms} lazy={legal('paidTerms', LEGAL_VERSION)} />
          <Route path={`/terms/${LEGAL_VERSION_14}`} handle={{}} lazy={releasedLegal('terms', LEGAL_VERSION_14)} />
          <Route path={`/privacy/${LEGAL_VERSION_14}`} handle={{}} lazy={releasedLegal('privacy', LEGAL_VERSION_14)} />
          <Route path={`/privacy-consent/${LEGAL_VERSION_14}`} handle={{}} lazy={releasedLegal('privacyConsent', LEGAL_VERSION_14)} />
          <Route path={`/marketing-consent/${LEGAL_VERSION_14}`} handle={{}} lazy={releasedLegal('marketingConsent', LEGAL_VERSION_14)} />
          <Route element={<RequireAuth />}>
            <Route path="/profiles/:id" handle={ROUTE_HANDLE.profile} lazy={profile} />
            <Route path="/hub" handle={ROUTE_HANDLE.hub} lazy={page(() => import('@web/pages/hub/hub-page'))} />
            <Route path="/social" handle={ROUTE_HANDLE.social} lazy={page(() => import('@web/pages/social/social-page'))} />
            <Route path="/posts/:id" handle={ROUTE_HANDLE.post} lazy={page(() => import('@web/pages/social/post-page'))} />
            <Route path="/me" handle={ROUTE_HANDLE.my} lazy={page(() => import('@web/pages/my/my-page'))} />
            {APPLICATION_PAGE_OFFERED ? <Route path="/applications/:id" handle={ROUTE_HANDLE.application} lazy={page(() => import('../pages/applications/application-page'))} /> : null}
            <Route path="/offers" handle={ROUTE_HANDLE.offers} lazy={page(() => import('@web/pages/offers/offers-page'))} />
            <Route path="/offers/:id" handle={ROUTE_HANDLE.offer} lazy={page(() => import('@web/pages/offers/offer-detail-page'))} />
            <Route path="/notifications" handle={ROUTE_HANDLE.notifications} lazy={page(() => import('@web/pages/notifications/notifications-page'))} />
            <Route path="/settings" handle={ROUTE_HANDLE.settings} lazy={page(() => import('@web/pages/settings/settings-page'))} />
            <Route path="/settings/blocked" handle={ROUTE_HANDLE.blocked} lazy={page(() => import('@web/pages/settings/blocked-page'))} />
            <Route path="/employer/verify" handle={ROUTE_HANDLE.employerVerify} lazy={page(() => import('@web/app-company/pages/employer/verify-page'))} />
            <Route path="/employer/postings" handle={ROUTE_HANDLE.employerPostings} lazy={page(() => import('@web/app-company/pages/employer/postings-page'))} />
            <Route path="/employer/postings/new" handle={ROUTE_HANDLE.employerPostingNew} lazy={page(() => import('@web/app-company/pages/employer/posting-editor-page'))} />
            <Route path="/employer/postings/:id/edit" handle={ROUTE_HANDLE.employerPostingEdit} lazy={page(() => import('@web/app-company/pages/employer/posting-editor-page'))} />
            <Route path="/employer/postings/:id/applicants" handle={ROUTE_HANDLE.employerApplicants} lazy={page(() => import('@web/app-company/pages/employer/applicants-page'))} />
            <Route
              path="/employer/postings/:id/applicants/:applicationId" handle={ROUTE_HANDLE.employerApplicant}
              lazy={page(() => import('@web/app-company/pages/employer/applicant-page'))}
            />
            <Route path="/employer/chat" handle={ROUTE_HANDLE.employerChat} lazy={page(() => import('@web/app-company/pages/employer/chat-page'))} />
            <Route path="/employer/chat/new" handle={ROUTE_HANDLE.employerChatNew} lazy={page(() => import('@web/app-company/pages/employer/chat-new-page'))} />
            <Route path="/employer/chat/:id" handle={ROUTE_HANDLE.employerChatThread} lazy={page(() => import('@web/app-company/pages/employer/chat-thread-page'))} />
            <Route path="/employer/members" handle={ROUTE_HANDLE.employerMembers} lazy={page(() => import('@web/app-company/pages/employer/members-page'))} />
            <Route path="/employer/plans" handle={ROUTE_HANDLE.employerPlans} lazy={page(() => import('@web/app-company/pages/employer/plans-page'))} />
          </Route>
          <Route path="*" handle={ROUTE_HANDLE.notFound} lazy={page(() => import('@web/pages/not-found/not-found-page'))} />
        </Route>
      </Route>
    ),
  )

export const createAppRouter = () => createBrowserRouter(appRoutes(isWebView()))

const AppRouter = ({ router }: { router?: ReturnType<typeof createAppRouter> }) => {
  const [shown] = useState(() => router ?? createAppRouter())
  return <RouterProvider router={shown} />
}

export default AppRouter
