import type { Session } from '@push/api-client'
import { ApiError, authExchange, clearPendingLogin, readPendingLogin, PhoneConsent, termsPending, pathAfterAuth } from '../../features/auth'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { takePkceVerifier } from '../../shared/auth/pkce'
import { takeReturnTo } from '../../shared/auth/return-path'
import { sessionStore } from '../../shared/auth/session'
import { emailTakenCopy } from '../../features/auth'
import LoginPage from './login-page'
import { CALLBACK_WAITING, EMPLOYER_WORKSPACE_REQUIRED_DETAIL, SIGN_IN_CANCELLED } from './constants'
import type { LoginState } from '../../features/auth'

const failureDetail = (caught: unknown) => {
  if (caught instanceof ApiError && caught.code === 'EMAIL_TAKEN') return emailTakenCopy(caught.details?.accountType)
  return undefined
}

const CallbackPage = () => {
  const [params] = useSearchParams()
  const code = params.get('code')
  const navigate = useNavigate()
  const started = useRef(false)
  const [{ provider, accountType }] = useState(() => readPendingLogin(params))
  const [consent, setConsent] = useState<Session | null>(null)
  const loginPath = accountType === 'EMPLOYER' ? '/login?accountType=EMPLOYER' : '/login'
  const finish = (session: Session) => {
    sessionStore.save(session)
    navigate(pathAfterAuth(takeReturnTo(), session), { replace: true })
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    const fail = (detail?: string) => {
      clearPendingLogin()
      const state: LoginState = { failed: provider, detail }
      navigate(loginPath, { replace: true, state })
    }
    const verifier = takePkceVerifier()
    if (params.get('error') === 'EMPLOYER_WORKSPACE_REQUIRED') {
      clearPendingLogin()
      const state: LoginState = { failed: 'google', detail: EMPLOYER_WORKSPACE_REQUIRED_DETAIL }
      navigate('/login?accountType=EMPLOYER', { replace: true, state })
      return
    }
    if (params.get('error') === SIGN_IN_CANCELLED || (!code && !verifier && !params.get('error'))) {
      clearPendingLogin()
      navigate(loginPath, { replace: true })
      return
    }
    if (!code || !verifier) {
      fail()
      return
    }
    const run = async () => {
      try {
        const result = await authExchange({ code, codeVerifier: verifier })
        clearPendingLogin()
        if (await termsPending(result)) setConsent(result)
        else finish(result)
      } catch (caught) {
        fail(failureDetail(caught))
      }
    }
    void run()
  }, [code, finish, loginPath, navigate, params, provider])

  if (consent) return <PhoneConsent session={consent} onDone={finish} />

  return (
    <>
      <p className="callback-wait" role="status">{CALLBACK_WAITING}</p>
      <div inert style={{ display: 'contents' }}>
        <LoginPage initialType={accountType} />
      </div>
    </>
  )
}

export default CallbackPage
