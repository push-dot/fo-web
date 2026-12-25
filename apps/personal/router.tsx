import { Route } from 'react-router-dom'
import { browserPosting, notFoundRoute, posting, profile, sharedGuestRoutes, sharedSignedInRoutes } from '@web/pages/routes'
import WebViewNotFound from '@web/pages/not-found/web-view-not-found'
import { createRouter, type AppParts } from '@web/shell/app-routes'
import { personalSignedInRoutes, personalStart } from './routes'

export const personalParts = (): AppParts => ({
  inApp: { posting, profile, notFound: <WebViewNotFound /> },
  start: <Route path="/" {...personalStart} />,
  guest: sharedGuestRoutes,
  browserPosting,
  signedIn: (
    <>
      {sharedSignedInRoutes}
      {personalSignedInRoutes}
    </>
  ),
  notFound: notFoundRoute,
})

export const createPersonalRouter = () => createRouter(personalParts)
