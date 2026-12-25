import { Navigate } from 'react-router-dom'
import { useSession } from '../shared/auth/use-session'
import { CompanyOnly } from '../features/auth'

const CompanyStart = () => {
  const session = useSession()
  if (!session) return <Navigate to="/login" replace />
  return session.user.accountType === 'EMPLOYER' ? <Navigate to="/employer/postings" replace /> : <CompanyOnly />
}

export default CompanyStart
