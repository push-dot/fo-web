import { browserSessionStorage } from '../../../shared/utils/storage/browser-storage'
import { SIGNUP_KEPT_KEY } from '../constants'

export type SignupKept = {
  step: 'mail' | 'business' | 'phone' | 'phoneCode'
  displayName: string
  email: string
  token?: string
  phone?: string
  expiresAt: string
  resendAt: number
}

export const readSignupKept = (): SignupKept | null => {
  try {
    const kept = JSON.parse(browserSessionStorage()?.getItem(SIGNUP_KEPT_KEY) ?? 'null') as SignupKept | null
    return kept && Date.parse(kept.expiresAt) > Date.now() ? kept : null
  } catch {
    return null
  }
}

export const keepSignup = (kept: SignupKept | null) => {
  if (kept) browserSessionStorage()?.setItem(SIGNUP_KEPT_KEY, JSON.stringify(kept))
  else browserSessionStorage()?.removeItem(SIGNUP_KEPT_KEY)
}
