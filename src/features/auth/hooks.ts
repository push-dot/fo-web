import type { AccountType } from '@push/api-client'
import { useState } from 'react'
import { createPkce, savePkceVerifier } from '../../shared/auth/pkce'
import type { OAuthProvider } from './utils/login-providers'
import { savePendingLogin } from './utils/pending-login'
import { authStart, signOut } from './api/fetchers'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CALLBACK_PATH } from './constants'

export const useOAuthStart = () => {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState<OAuthProvider | null>(null)

  const start = async (provider: OAuthProvider, accountType: AccountType) => {
    setFailed(null)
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
