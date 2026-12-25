import '@push/design-system/tokens.css'
import './styles.css'
import './print.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyMockSearch } from './app/mock-bootstrap'
import Providers from './app/providers'
import AppRouter from './app/router'
import { restoreSession } from './shared/api/client'
import { watchErrors } from './shared/monitoring'
import { sessionStore } from './shared/auth/session'
import { isWebView } from './shared/utils/bridge'
import { holdForFonts } from './shared/utils/hold-for-fonts'

watchErrors()

if (isWebView()) holdForFonts()

const faces = import('@fontsource-variable/noto-sans-kr').catch(() => undefined)
const soon = isWebView() ? faces : Promise.race([faces, new Promise((resolve) => setTimeout(resolve, 50))])

const Main = () => (
  <StrictMode>
    <Providers>
      <AppRouter />
    </Providers>
  </StrictMode>
)

void applyMockSearch(window.location.search, sessionStore).then(restoreSession).then(() => soon).then(() => {
  createRoot(document.getElementById('root')!).render(<Main />)
})

export default Main
