import { useEffect } from 'react'
import { useNavigate, useRouteError } from 'react-router-dom'
import { isWebView } from '@web/core/utils/bridge'
import { reportError } from '@web/core/monitoring'
import { usePageMeta } from '@web/core/seo/use-page-meta'
import { ROUTE_ERROR_META } from '@web/core/routes/constants'
import ErrorScreen from './error-screen'

const RouteError = () => {
  const error = useRouteError()
  const navigate = useNavigate()
  useEffect(() => {
    console.error(error)
    reportError(error)
  }, [error])
  useEffect(() => {
    const reload = () => window.location.reload()
    window.addEventListener('online', reload, { once: true })
    return () => window.removeEventListener('online', reload)
  }, [])
  usePageMeta(isWebView() ? undefined : ROUTE_ERROR_META)
  return (
    <ErrorScreen
      onHome={isWebView() ? undefined : () => navigate('/')}
      onRetry={() => window.location.reload()}
    />
  )
}

export default RouteError
