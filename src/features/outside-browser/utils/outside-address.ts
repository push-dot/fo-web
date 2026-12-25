import type { AccountType } from '@push/api-client'

const SIGN_IN_PATHS = new Set(['/login', '/signup'])

export const outsideAddress = (href: string, returnTo: string, accountType: AccountType) => {
  const address = new URL(href)
  if (!SIGN_IN_PATHS.has(address.pathname)) return address.href
  if (accountType === 'EMPLOYER') address.searchParams.set('accountType', accountType)
  if (returnTo !== '/') address.searchParams.set('next', returnTo)
  return address.href
}
