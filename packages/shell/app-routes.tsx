import type { ReactNode } from 'react'
import { Route, createBrowserRouter, createRoutesFromElements } from 'react-router-dom'
import { currentSide } from '@web/core/config/side'
import { page } from '@web/core/routes/page'
import { isWebView } from '@web/core/utils/bridge'
import { askPostingEarly } from './early-posting'
import PostingsRedirect from './postings-redirect'
import RequireAuth from './require-auth'
import RouteError from './route-error'
import ScrollRoot from './scroll-root'

type Lazy = ReturnType<typeof page>

export type AppParts = {
  inApp: { posting: Lazy; profile: Lazy; notFound: ReactNode }
  outside?: ReactNode
  start: ReactNode
  guest: ReactNode
  browserPosting: Lazy
  signedIn: ReactNode
  notFound: ReactNode
}

const leaveForOtherHost = async ({ request }: { request: Request }) => {
  const { hostMove } = await import('@web/core/config/hosts')
  const move = hostMove(new URL(request.url))
  if (!move) return null
  window.location.replace(move)
  return new Promise<never>(() => {})
}

const hostGate = () => (currentSide() ? { loader: leaveForOtherHost, shouldRevalidate: () => true } : {})

export const appRoutes = (webView: boolean, parts: AppParts) =>
  createRoutesFromElements(
    webView ? (
      <Route element={<ScrollRoot />} errorElement={<RouteError />}>
        <Route path="/postings/:id" lazy={parts.inApp.posting} />
        <Route path="/profiles/:id" lazy={parts.inApp.profile} />
        <Route path="*" element={parts.inApp.notFound} />
      </Route>
    ) : (
      <Route element={<ScrollRoot />} errorElement={<RouteError />} {...hostGate()}>
        <Route path="/postings" element={<PostingsRedirect />} />
        {parts.outside}
        <Route lazy={page(() => import('./shell'))}>
          {parts.start}
          {parts.guest}
          <Route path="/postings/:id" loader={askPostingEarly} lazy={parts.browserPosting} />
          <Route element={<RequireAuth />}>{parts.signedIn}</Route>
          {parts.notFound}
        </Route>
      </Route>
    ),
  )

export const createRouter = (parts: (webView: boolean) => AppParts) => {
  const webView = isWebView()
  return createBrowserRouter(appRoutes(webView, parts(webView)))
}
