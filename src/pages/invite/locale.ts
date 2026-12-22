import type { InviteLocale } from './constants'

export const inviteLocale = (language: string | undefined): InviteLocale =>
  language?.toLowerCase().startsWith('ko') ? 'ko' : 'en'

export const currentLocale = (): InviteLocale =>
  typeof navigator === 'undefined' ? 'ko' : inviteLocale(navigator.language)
