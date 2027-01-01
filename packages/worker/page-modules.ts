import { APPLICATION_PAGE_OFFERED } from '../core/config/application-page'

type PageTable = Record<string, readonly string[]>

const pages = (name: string) => `packages/pages/${name}.tsx`
const company = (name: string) => `apps/company/pages/${name}.tsx`

export const SHELL_MODULE = 'packages/shell/shell.tsx'

export const PAGE_MODULES: Record<'shared' | 'personal' | 'company', PageTable> = {
  shared: {
    '/jobs': [pages('jobs/jobs-page')],
    '/search': [pages('search/search-page')],
    '/login': [pages('login/login-page')],
    '/signup': [pages('login/signup-page')],
    '/auth/callback': [pages('login/callback-page')],
    '/auth/verify': [pages('login/verify-page')],
    '/profiles/:id': [pages('profile/profile-page')],
    '/hub': [pages('hub/hub-page')],
    '/social': [pages('social/social-page')],
    '/posts/:id': [pages('social/post-page')],
    '/me': [pages('my/my-page')],
    '/offers': [pages('offers/offers-page')],
    '/offers/:id': [pages('offers/offer-detail-page')],
    '/notifications': [pages('notifications/notifications-page')],
    '/settings': [pages('settings/settings-page')],
    '/settings/blocked': [pages('settings/blocked-page')],
    '/postings/:id': [pages('posting/posting-page'), pages('not-found/not-found-page')],
  },
  personal: {
    '/': [pages('jobs/jobs-page')],
    ...(APPLICATION_PAGE_OFFERED ? { '/applications/:id': ['apps/personal/pages/applications/application-page.tsx'] } : {}),
  },
  company: {
    '/': ['apps/company/company-start.tsx', pages('login/login-page')],
    '/invites/:token': [company('employer/invite-page')],
    '/auth/reset': [company('reset/reset-page')],
    '/employer/verify': [company('employer/verify-page')],
    '/employer/postings': [company('employer/postings-page')],
    '/employer/postings/new': [company('employer/posting-editor-page')],
    '/employer/postings/:id/edit': [company('employer/posting-editor-page')],
    '/employer/postings/:id/applicants': [company('employer/applicants-page')],
    '/employer/postings/:id/applicants/:applicationId': [company('employer/applicant-page')],
    '/employer/chat': [company('employer/chat-page')],
    '/employer/chat/new': [company('employer/chat-new-page')],
    '/employer/chat/:id': [company('employer/chat-thread-page')],
    '/employer/members': [company('employer/members-page')],
    '/employer/plans': [company('employer/plans-page')],
  },
}
