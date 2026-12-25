import type { EmailSignupInput } from '@push/api-client'

import type { AccountType } from './access'
import { appleSignInLive } from '../../../shared/config/apple-sign-in'
import { EMAIL_TAKEN_EMPLOYER_COPY, EMAIL_TAKEN_PERSONAL_COPY, PASSWORD_LENGTH_COPY, PASSWORD_MAX, PASSWORD_MIN } from '../constants'

export type OAuthProvider = 'google' | 'apple' | 'github'
export type LoginProvider = OAuthProvider | 'phone' | 'email'

const PERSONAL_PROVIDERS: LoginProvider[] = ['google', 'github', 'phone']
const PERSONAL_PROVIDERS_WITH_APPLE: LoginProvider[] = ['google', 'apple', 'github', 'phone']
const EMPLOYER_PROVIDERS: LoginProvider[] = ['google', 'email']

export const loginProviders = (accountType: AccountType): LoginProvider[] => {
  if (accountType === 'EMPLOYER') return [...EMPLOYER_PROVIDERS]
  return [...(appleSignInLive() ? PERSONAL_PROVIDERS_WITH_APPLE : PERSONAL_PROVIDERS)]
}

export const emailTakenCopy = (accountType: unknown) =>
  accountType === 'EMPLOYER' ? EMAIL_TAKEN_EMPLOYER_COPY : EMAIL_TAKEN_PERSONAL_COPY

export const passwordError = (password: string) => {
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return PASSWORD_LENGTH_COPY
  return null
}

type SignupForm = Omit<EmailSignupInput, 'agreeTerms' | 'consentReference'> & { terms: boolean }

export const emailSignupInput = ({ terms, ...form }: SignupForm): EmailSignupInput | null =>
  terms ? { ...form, agreeTerms: true } : null
