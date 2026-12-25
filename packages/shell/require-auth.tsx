import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { saveReturnTo } from '@web/core/session/return-path'
import { useSession } from '@web/core/session/use-session'
import { CompanyOnly, employerGate, needsLogin, gateAccount } from '@web/auth'
import { REMOVED_BODY, REMOVED_TITLE, VERIFY_LINK, useMembership } from '@web/features/company'
import StateBlock from '@web/ui/state-block'

const RequireAuth = () => {
  const location = useLocation()
  const session = useSession()
  const { removed } = useMembership()
  const gate = employerGate(location.pathname, gateAccount(session))
  if (removed)
    return (
      <main className="page biz-page">
        <StateBlock
          icon="people"
          title={REMOVED_TITLE}
          description={REMOVED_BODY}
          action={
            <Link className="btn pri sm" to="/employer/verify">
              {VERIFY_LINK}
            </Link>
          }
          boxed
        />
      </main>
    )
  if (gate === 'login' && session?.user.accountType === 'PERSONAL' && location.pathname.startsWith('/employer/')) return <CompanyOnly />
  if (needsLogin(location.pathname, session !== null) || gate === 'login') {
    saveReturnTo(`${location.pathname}${location.search}`)
    return <Navigate to="/login" replace />
  }
  if (gate === 'verify') return <Navigate to="/employer/verify" replace />
  return <Outlet />
}

export default RequireAuth
