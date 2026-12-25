import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, type createBrowserRouter } from 'react-router-dom'
import { restoreSession } from '@web/core/api/client'
import { reportOnce, watchErrors } from '@web/core/monitoring'
import { sessionStore } from '@web/core/session/session'
import { isWebView } from '@web/core/utils/bridge'
import { holdForFonts } from '@web/core/utils/hold-for-fonts'
import { applyMockSearch } from './mock-bootstrap'
import Providers from './providers'
import DropFirstView, { firstView, routerReady, seedFirstData } from './take-over'

type Router = ReturnType<typeof createBrowserRouter>

const loadFaces = () => import('@fontsource-variable/noto-sans-kr').catch((error) => reportOnce('fonts not loaded', error))

export const boot = (createAppRouter: () => Router) => {
  watchErrors()
  if (isWebView()) holdForFonts()
  const listShown = document.querySelector('#first .jc') !== null
  const faces = listShown ? Promise.resolve(undefined) : loadFaces()
  const soon = isWebView() ? faces : Promise.race([faces, new Promise((resolve) => setTimeout(resolve, 50))])

  const takeOver = async () => {
    if (!firstView()) return undefined
    seedFirstData()
    const router = createAppRouter()
    await routerReady(router)
    return router
  }

  void applyMockSearch(window.location.search, sessionStore).then(restoreSession).then(() => soon).then(takeOver).then((taken) => {
    const router = taken ?? createAppRouter()
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <Providers>
          <RouterProvider router={router} />
          <DropFirstView />
        </Providers>
      </StrictMode>,
    )
    if (listShown) setTimeout(loadFaces)
  })
}
