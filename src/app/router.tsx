import { useState } from 'react'
import { Route, RouterProvider } from 'react-router-dom'
import { LEGAL_VERSION } from '@push/shared'
import { LEGAL_VERSION_11, LEGAL_VERSION_14 } from '@web/core/api/legal-versions'
import { currentSide } from '@web/core/config/side'
import { OLDER_LEGAL_HANDLE, ROUTE_HANDLE } from '@web/core/routes/constants'
import { page } from '@web/core/routes/page'
import { isWebView } from '@web/core/utils/bridge'
import WebViewNotFound from '@web/pages/not-found/web-view-not-found'
import { browserPosting, notFoundRoute, posting, profile, sharedGuestRoutes, sharedSignedInRoutes } from '@web/pages/routes'
import { appRoutes as routesOf, createRouter, type AppParts } from '@web/shell/app-routes'
import { companyGuestRoutes, companySignedInRoutes, companyStart } from '@web/app-company/routes'
import { personalSignedInRoutes, personalStart } from '@web/app-personal/routes'
import type { LegalKind } from '../pages/legal/constants'

const legal = (kind: LegalKind, version?: string) => async () => {
  const { default: LegalPage } = await import('../pages/legal/legal-page')
  return { Component: () => <LegalPage kind={kind} version={version} /> }
}

const releasedLegal = (kind: LegalKind, version: string) => async () => {
  const { default: ReleasedLegalPage } = await import('./released-legal-page')
  return { Component: () => <ReleasedLegalPage kind={kind} version={version} /> }
}

const START = {
  personal: personalStart,
  company: companyStart,
  both: { handle: ROUTE_HANDLE.home, lazy: page(() => import('../pages/home/home-page')) },
}

const parts = (): AppParts => ({
  inApp: { posting, profile, notFound: <WebViewNotFound /> },
  outside: (
    <>
      <Route path="/invite" lazy={page(() => import('../pages/invite/invite-page'))} />
      <Route path="/invite/:code" lazy={page(() => import('../pages/invite/invite-page'))} />
    </>
  ),
  start: <Route path="/" {...START[currentSide() ?? 'both']} />,
  guest: (
    <>
      {sharedGuestRoutes}
      {companyGuestRoutes}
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
    </>
  ),
  browserPosting,
  signedIn: (
    <>
      {sharedSignedInRoutes}
      {companySignedInRoutes}
      {personalSignedInRoutes}
    </>
  ),
  notFound: notFoundRoute,
})

export const appRoutes = (webView: boolean) => routesOf(webView, parts())

export const createAppRouter = () => createRouter(parts)

const AppRouter = ({ router }: { router?: ReturnType<typeof createAppRouter> }) => {
  const [shown] = useState(() => router ?? createAppRouter())
  return <RouterProvider router={shown} />
}

export default AppRouter
