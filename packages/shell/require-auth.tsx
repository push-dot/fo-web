import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { saveReturnTo } from '@web/core/session/return-path'
import { useSession } from '@web/core/session/use-session'
import { CompanyOnly, employerGate, needsLogin, gateAccount } from '@web/auth'
import { useRemoval } from './use-removal'

const RequireAuth = () => {
  const location = useLocation()
  const session = useSession()
  const RemovedNotice = useRemoval()
  const gate = employerGate(location.pathname, gateAccount(session))
  if (RemovedNotice) return <RemovedNotice />
  if (gate === 'login' && session?.user.accountType === 'PERSONAL' && location.pathname.startsWith('/employer/')) return <CompanyOnly />
  if (needsLogin(location.pathname, session !== null) || gate === 'login') {
    saveReturnTo(`${location.pathname}${location.search}`)
    return <Navigate to="/login" replace />
  }
  if (gate === 'verify') return <Navigate to="/employer/verify" replace />
  return <Outlet />
}

export default RequireAuth
