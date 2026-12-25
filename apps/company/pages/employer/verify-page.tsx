import type { BusinessInput, Company } from '@push/api-client'
import { BusinessForm, VerifyDone, VerifySteps, companiesVerify } from '../../../../src/features/company'
import { useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'

import { sessionStore } from '@web/core/session/session'
import { VERIFY_LEAD, VERIFY_TITLE } from './constants'
import { authMe } from '../../../../src/features/auth'

const VerifyPage = () => {
  const [done, setDone] = useState<Company | null>(null)
  const [verified] = useState(() => Boolean(sessionStore.load()?.user.companyId))

  const registered = useRef<Company | null>(null)

  const verify = async (input: BusinessInput) => {
    const company = (registered.current ??= await companiesVerify(input))
    const me = await authMe()
    const current = sessionStore.load()
    if (current) {
      sessionStore.save({
        ...current,
        user: { ...current.user, companyId: me.companyId, companyRole: me.companyRole },
      })
    }
    setDone(company)
  }

  if (done) {
    return (
      <main className="auth-card wide">
        <VerifySteps current={3} />
        <VerifyDone company={done} />
      </main>
    )
  }

  if (verified) return <Navigate to="/employer/postings" replace />

  return (
    <main className="auth-card wide">
      <VerifySteps current={2} />
      <header className="auth-lead">
        <h1>{VERIFY_TITLE}</h1>
        <p>{VERIFY_LEAD}</p>
      </header>
      <BusinessForm autoFocus onVerify={verify} />
    </main>
  )
}

export default VerifyPage
