import type { BusinessInput } from '@push/api-client'
import { browserSessionStorage } from '@web/core/utils/storage/browser-storage'
import { SIGNUP_KEPT_KEY } from '../constants'

type SignupKept = {
  step: 'mail' | 'business' | 'phone' | 'phoneCode'
  displayName: string
  email: string
  token?: string
  phone?: string
  business?: BusinessInput
  expiresAt: string
  resendAt: number
}

export const readSignupKept = (): SignupKept | null => {
  try {
    const kept = JSON.parse(browserSessionStorage()?.getItem(SIGNUP_KEPT_KEY) ?? 'null') as SignupKept | null
    if (kept && Date.parse(kept.expiresAt) > Date.now()) return kept
    keepSignup(null)
    return null
  } catch {
    return null
  }
}

export const keepSignup = (kept: SignupKept | null) => {
  if (kept) browserSessionStorage()?.setItem(SIGNUP_KEPT_KEY, JSON.stringify(kept))
  else browserSessionStorage()?.removeItem(SIGNUP_KEPT_KEY)
}
