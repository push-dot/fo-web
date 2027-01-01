import { Route } from 'react-router-dom'
import { ROUTE_HANDLE } from '@web/core/routes/constants'
import { page } from '@web/core/routes/page'
import { sessionStore } from '@web/core/session/session'
import { askChatEarly } from './ask-chat-early'

export const companyStart = {
  handle: ROUTE_HANDLE.login,
  lazy: async () => {
    const [{ default: Component }] = await Promise.all([
      import('./company-start'),
      sessionStore.load() ? import('./pages/employer/postings-page') : import('@web/pages/login/login-page'),
    ])
    return { Component }
  },
}

export const companyGuestRoutes = (
  <>
    <Route path="/invites/:token" handle={ROUTE_HANDLE.invite} lazy={page(() => import('./pages/employer/invite-page'))} />
    <Route path="/auth/reset" handle={ROUTE_HANDLE.authReset} lazy={page(() => import('./pages/reset/reset-page'))} />
  </>
)

export const companySignedInRoutes = (
  <>
    <Route path="/employer/verify" handle={ROUTE_HANDLE.employerVerify} lazy={page(() => import('./pages/employer/verify-page'))} />
    <Route path="/employer/postings" handle={ROUTE_HANDLE.employerPostings} lazy={page(() => import('./pages/employer/postings-page'))} />
    <Route path="/employer/postings/new" handle={ROUTE_HANDLE.employerPostingNew} lazy={page(() => import('./pages/employer/posting-editor-page'))} />
    <Route path="/employer/postings/:id/edit" handle={ROUTE_HANDLE.employerPostingEdit} lazy={page(() => import('./pages/employer/posting-editor-page'))} />
    <Route path="/employer/postings/:id/applicants" handle={ROUTE_HANDLE.employerApplicants} lazy={page(() => import('./pages/employer/applicants-page'))} />
    <Route path="/employer/postings/:id/applicants/:applicationId" handle={ROUTE_HANDLE.employerApplicant} lazy={page(() => import('./pages/employer/applicant-page'))} />
    <Route path="/employer/chat" handle={ROUTE_HANDLE.employerChat} loader={askChatEarly} lazy={page(() => import('./pages/employer/chat-page'))} />
    <Route path="/employer/chat/new" handle={ROUTE_HANDLE.employerChatNew} loader={askChatEarly} lazy={page(() => import('./pages/employer/chat-new-page'))} />
    <Route path="/employer/chat/:id" handle={ROUTE_HANDLE.employerChatThread} loader={askChatEarly} lazy={page(() => import('./pages/employer/chat-thread-page'))} />
    <Route path="/employer/members" handle={ROUTE_HANDLE.employerMembers} lazy={page(() => import('./pages/employer/members-page'))} />
    <Route path="/employer/plans" handle={ROUTE_HANDLE.employerPlans} lazy={page(() => import('./pages/employer/plans-page'))} />
  </>
)
