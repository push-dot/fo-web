import type { AccountType } from '@push/api-client'
import { useEffect, useState } from 'react'
import { createPkce, savePkceVerifier } from '../../shared/auth/pkce'
import { saveReturnTo } from '../../shared/auth/return-path'
import { inAppBrowser } from '../../shared/utils/in-app-browser'
import { askToOpenOutside } from '../../shared/utils/outside-store'
import type { OAuthProvider } from './utils/login-providers'
import { savePendingLogin } from './utils/pending-login'
import { authStart, signOut } from './api/fetchers'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CALLBACK_PATH } from './constants'

export const useOAuthStart = () => {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState<OAuthProvider | null>(null)

  useEffect(() => {
    const back = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false)
    }
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])

  const start = async (provider: OAuthProvider, accountType: AccountType) => {
    setFailed(null)
    if (provider === 'google' && inAppBrowser()) {
      askToOpenOutside(accountType)
      return
    }
    setPending(true)
    try {
      const { verifier, challenge } = await createPkce()
      savePkceVerifier(verifier)
      savePendingLogin({ provider, accountType })
      const started = await authStart(provider, {
        codeChallenge: challenge,
        redirectUri: `${window.location.origin}${CALLBACK_PATH}`,
        accountType,
      })
      window.location.assign(started.authorizationUrl)
    } catch {
      setFailed(provider)
      setPending(false)
    }
  }

  return { start, pending, failed, clearFailed: () => setFailed(null) }
}

export const useSignOut = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return async (options?: { revoke?: boolean }) => {
    await signOut(queryClient, options)
    navigate('/')
  }
}

export const useNextParam = () => {
  const [params] = useSearchParams()
  const next = params.get('next')
  useEffect(() => {
    if (next) saveReturnTo(next)
  }, [next])
}
