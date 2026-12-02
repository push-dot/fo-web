import { FREE_MAIL_DOMAINS } from './constants'

export const isFreeMail = (email: string): boolean => {
  const at = email.lastIndexOf('@')
  return at >= 0 && FREE_MAIL_DOMAINS.has(email.slice(at + 1).trim().toLowerCase())
}
