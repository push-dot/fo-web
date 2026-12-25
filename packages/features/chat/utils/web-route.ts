import { matchPath } from 'react-router-dom'

export const WEB_ROUTES = [
  '/',
  '/jobs',
  '/search',
  '/postings/:id',
  '/profiles/:id',
  '/hub',
  '/social',
  '/posts/:id',
  '/me',
  '/offers',
  '/offers/:id',
  '/notifications',
  '/settings',
  '/settings/blocked',
  '/support',
  '/terms',
  '/privacy',
  '/paid-terms',
  '/privacy-consent',
  '/marketing-consent',
  '/employer/verify',
  '/employer/postings',
  '/employer/postings/new',
  '/employer/postings/:id/edit',
  '/employer/postings/:id/applicants',
  '/employer/postings/:id/applicants/:applicationId',
  '/employer/chat',
  '/employer/chat/new',
  '/employer/chat/:id',
  '/employer/members',
  '/employer/plans',
] as const

export const isWebRoute = (href: string) => {
  if (!href.startsWith('/') || href.startsWith('//') || href.includes('\\')) return false
  const path = href.split(/[?#]/)[0] ?? ''
  if (path.split('/').some((part) => /^(\.|%2e){1,2}$/i.test(part))) return false
  return WEB_ROUTES.some((pattern) => matchPath(pattern, path) !== null)
}
