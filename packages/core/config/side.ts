import { SITE_ORIGIN } from '../seo/constants'

export type Side = 'personal' | 'company'

export const sideOf = (hostname: string): Side | null => (hostname.startsWith('personal.') ? 'personal' : hostname.startsWith('company.') ? 'company' : null)

export const currentSide = () => (typeof window === 'undefined' ? null : sideOf(window.location.hostname))

export const baseHost = (url: URL) => url.host.slice(url.host.indexOf('.') + 1)

export const sideOrigin = (url: URL, side: Side) => `${url.protocol}//${side}.${baseHost(url)}`

export const pageOrigin = (url: URL, path = '/') => {
  if (!sideOf(url.hostname)) return SITE_ORIGIN
  return path.startsWith('/postings/') ? sideOrigin(url, 'personal') : url.origin
}
