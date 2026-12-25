import '@push/design-system/tokens.css'
import '../packages/ui/styles.css'
import '../packages/ui/print.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyMockSearch } from '@web/shell/mock-bootstrap'
import Providers from '@web/shell/providers'
import AppRouter, { createAppRouter } from './app/router'
import DropFirstView, { firstView, routerReady, seedFirstData } from '@web/shell/take-over'
import { restoreSession } from '@web/core/api/client'
import { watchErrors } from '@web/core/monitoring'
import { sessionStore } from '@web/core/session/session'
import { isWebView } from '@web/core/utils/bridge'
import { holdForFonts } from '@web/core/utils/hold-for-fonts'

watchErrors()

if (isWebView()) holdForFonts()

const loadFaces = () => import('@fontsource-variable/noto-sans-kr').catch(() => undefined)
const listShown = document.querySelector('#first .jc') !== null
const faces = listShown ? Promise.resolve(undefined) : loadFaces()
const soon = isWebView() ? faces : Promise.race([faces, new Promise((resolve) => setTimeout(resolve, 50))])

const Main = ({ router }: { router?: ReturnType<typeof createAppRouter> }) => (
  <StrictMode>
    <Providers>
      <AppRouter router={router} />
      <DropFirstView />
    </Providers>
  </StrictMode>
)

const takeOver = async () => {
  if (!firstView()) return undefined
  seedFirstData()
  const router = createAppRouter()
  await routerReady(router)
  return router
}

void applyMockSearch(window.location.search, sessionStore).then(restoreSession).then(() => soon).then(takeOver).then((router) => {
  createRoot(document.getElementById('root')!).render(<Main router={router} />)
  if (listShown) setTimeout(loadFaces)
})

export default Main
