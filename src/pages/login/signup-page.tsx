import type { Session } from '@push/api-client'
import { AccountTypeControl, AuthProviderButton, loginProviders, useOAuthStart, PhoneFlow, pathAfterAuth } from '../../features/auth'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { takeReturnTo } from '../../shared/auth/return-path'
import { sessionStore } from '../../shared/auth/session'
import EmployerSignup from './employer-signup'
import { LOGIN_PERSONAL_LEAD, LOGIN_PERSONAL_TITLE, LOGIN_SUBMIT_COPY, OTHER_SIGNUP_METHOD, SIGNUP_HAS_ACCOUNT } from './constants'

const SignupPage = () => {
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const oauth = useOAuthStart()
  const [employer, setEmployer] = useState(params.get('accountType') === 'EMPLOYER')
  const pendingToken = (location.state as { pendingToken?: string } | null)?.pendingToken
  const [phone, setPhone] = useState(Boolean(pendingToken))

  if (phone) {
    return (
      <PhoneFlow
        pendingToken={pendingToken}
        backLabel={pendingToken ? undefined : OTHER_SIGNUP_METHOD}
        onBack={pendingToken ? undefined : () => setPhone(false)}
        onProvider={(provider) => void oauth.start(provider, 'PERSONAL')}
        onDone={(session: Session) => {
          sessionStore.save(session)
          navigate(pathAfterAuth(takeReturnTo(), session), { replace: true })
        }}
      />
    )
  }
  if (!employer) {
    return (
      <main className="auth-card">
        <header className="auth-lead">
          <h1>{LOGIN_PERSONAL_TITLE}</h1>
          <p>{LOGIN_PERSONAL_LEAD}</p>
        </header>
        <AccountTypeControl
          value="PERSONAL"
          onChange={(next) => next === 'EMPLOYER' && setEmployer(true)}
        />
        <div className="auth-providers">
          {loginProviders('PERSONAL').map((provider) =>
            provider === 'email' ? null : (
              <AuthProviderButton
                key={provider}
                provider={provider}
                disabled={oauth.pending}
                onClick={() => (provider === 'phone' ? setPhone(true) : void oauth.start(provider, 'PERSONAL'))}
              />
            ),
          )}
        </div>
        <p className="auth-foot">
          {SIGNUP_HAS_ACCOUNT} <Link to="/login">{LOGIN_SUBMIT_COPY}</Link>
        </p>
      </main>
    )
  }
  return (
    <EmployerSignup
      initialEmail={params.get('email') ?? ''}
      onPersonal={() => setEmployer(false)}
    />
  )
}

export default SignupPage
