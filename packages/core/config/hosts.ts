import { baseHost, sideOf, sideOrigin, type Side } from './side'

const MAIN_SITE_PATH = /^\/(terms|privacy|paid-terms|privacy-consent|marketing-consent|support|invite)(\/|$)/i
const COMPANY_PATH = /^\/(employer|invites|auth\/reset)(\/|$)/i
const PERSONAL_PATH = /^\/applications\//i
const SIGN_IN_PATH = /^\/(login|signup)\/*$/i
const MY_PATH = /^\/me\/*$/i
const PERSONAL_TABS = ['profile', 'documents', 'links']
const PERSONAL_CHIPS = ['applications', 'calendar']
const STAGING_LABEL = /^staging\./

const sideFor = ({ pathname, searchParams }: URL): Side | null => {
  if (COMPANY_PATH.test(pathname)) return 'company'
  if (PERSONAL_PATH.test(pathname)) return 'personal'
  if (MY_PATH.test(pathname)) {
    if (searchParams.get('tab') === 'company') return 'company'
    return PERSONAL_TABS.includes(searchParams.get('tab') ?? '') || PERSONAL_CHIPS.includes(searchParams.get('chip') ?? '') ? 'personal' : null
  }
  if (!SIGN_IN_PATH.test(pathname)) return null
  const accountType = searchParams.get('accountType')
  return accountType === 'EMPLOYER' ? 'company' : accountType === 'PERSONAL' ? 'personal' : null
}

export const hostMove = (url: URL) => {
  const side = sideOf(url.hostname)
  if (!side) return null
  const rest = `${url.pathname}${url.search}`
  if (MAIN_SITE_PATH.test(url.pathname)) return `${url.protocol}//${baseHost(url).replace(STAGING_LABEL, '')}${rest}`
  const to = sideFor(url)
  return to && to !== side ? `${sideOrigin(url, to)}${rest}` : null
}

export const hostHref = (path: string) => (typeof window === 'undefined' ? path : (hostMove(new URL(path, window.location.origin)) ?? path))
