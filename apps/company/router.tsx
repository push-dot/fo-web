import { Route } from 'react-router-dom'
import { browserPosting, notFoundRoute, posting, profile, sharedGuestRoutes, sharedSignedInRoutes } from '@web/pages/routes'
import WebViewNotFound from '@web/pages/not-found/web-view-not-found'
import { createRouter, type AppParts } from '@web/shell/app-routes'
import { companyGuestRoutes, companySignedInRoutes, companyStart } from './routes'

export const companyParts = (): AppParts => ({
  inApp: { posting, profile, notFound: <WebViewNotFound /> },
  start: <Route path="/" {...companyStart} />,
  guest: (
    <>
      {sharedGuestRoutes}
      {companyGuestRoutes}
    </>
  ),
  browserPosting,
  signedIn: (
    <>
      {sharedSignedInRoutes}
      {companySignedInRoutes}
    </>
  ),
  notFound: notFoundRoute,
})

export const createCompanyRouter = () => createRouter(companyParts)
