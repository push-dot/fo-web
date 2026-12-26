import { ApiError, atDocumentRevision, readEvents, type Api, type Application, type DataEnvelope, type StreamEvent } from '@push/api-client'
import { api, http } from './client'
import { dropSlot, sameKeyData, sameKeyForm, sameKeyPost, slotFor, unanswered } from './same-key'
import { notePictureRefusal } from '../utils/pictures-off'

export const legalStatus = (...args: Parameters<Api['legal']>) => api.legal(...args)

export const searchCatalog = (...args: Parameters<Api['search']>) => api.search(...args)

export const applicationsGet = (id: string) =>
  http.get<DataEnvelope<Application>>(`applications/${encodeURIComponent(id)}`).then((response) => response.data)

export const applicationsWithdraw = (id: string, expectedRevision: number) =>
  http.patch<DataEnvelope<Application>>(`applications/${encodeURIComponent(id)}`, { body: { expectedRevision, stage: 'WITHDRAWN' } }).then((response) => response.data)

export const applicationsSent = <T>(id: string) =>
  http.get<DataEnvelope<T>>(`applications/${encodeURIComponent(id)}/sent`).then((response) => response.data)

export const applicationsSentFile = (id: string, fileId: string) =>
  http.raw('GET', `applications/${encodeURIComponent(id)}/sent/files/${encodeURIComponent(fileId)}`)

export const applicationsList = (...args: Parameters<Api['applications']['list']>) => api.applications.list(...args)

export const authConfirmPasswordReset = (token: string, password: string) =>
  sameKeyPost<void>('auth/email/password-reset/confirm', { token, password })

export const authEmailLogin = (...args: Parameters<Api['auth']['emailLogin']>) => api.auth.emailLogin(...args)

export const authEmailSignup = (...args: Parameters<Api['auth']['emailSignup']>) => api.auth.emailSignup(...args)

export const authEmailVerify = (token: string, password: string) =>
  sameKeyData<Awaited<ReturnType<Api['auth']['emailVerify']>>>('auth/email/verify', { token, password })

export const authEmailSignupInvite = (body: { token: string; displayName: string; password: string; agreeTerms: true; termsVersion: string }) =>
  sameKeyData<Awaited<ReturnType<Api['auth']['emailVerify']>>>('auth/email/signup/invite', body)

export const authEmailSignupCode = (email: string, code: string) =>
  sameKeyData<Awaited<ReturnType<Api['auth']['emailSignupCode']>>>('auth/email/signup/code', { email, code })

export const authEmailSignupBusiness = (...args: Parameters<Api['auth']['emailSignupBusiness']>) =>
  api.auth.emailSignupBusiness(...args)

export const authEmailSignupPhoneSend = (...args: Parameters<Api['auth']['emailSignupPhoneSend']>) =>
  api.auth.emailSignupPhoneSend(...args)

export const authEmailSignupPhone = (token: string, phone: string, code: string) =>
  sameKeyData<Awaited<ReturnType<Api['auth']['emailSignupPhone']>>>('auth/email/signup/phone', { token, phone, code })

export const authExchange = (...args: Parameters<Api['auth']['exchange']>) => api.auth.exchange(...args)

export const authPhoneSend = (...args: Parameters<Api['auth']['phoneSend']>) => api.auth.phoneSend(...args)

export const authPhoneVerify = (body: Parameters<Api['auth']['phoneVerify']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['auth']['phoneVerify']>>>('auth/phone/verify', body)

export const authLogout = (...args: Parameters<Api['auth']['logout']>) => api.auth.logout(...args)

export const authMe = (...args: Parameters<Api['auth']['me']>) => api.auth.me(...args)

export const authPasswordResetEmail = (...args: Parameters<Api['auth']['passwordResetEmail']>) => api.auth.passwordResetEmail(...args)

export const authRequestPasswordReset = (...args: Parameters<Api['auth']['requestPasswordReset']>) => api.auth.requestPasswordReset(...args)

export const authStart = (...args: Parameters<Api['auth']['start']>) => api.auth.start(...args)

export const billingCompanyStatus = (...args: Parameters<Api['billing']['companyStatus']>) => api.billing.companyStatus(...args)

export const billingTossAuth = (...args: Parameters<Api['billing']['tossBillingAuth']>) => api.billing.tossBillingAuth(...args)

export const billingTossConfirm = (...args: Parameters<Api['billing']['tossBillingConfirm']>) => api.billing.tossBillingConfirm(...args)

export const billingTossTopup = (...args: Parameters<Api['billing']['tossTopup']>) => api.billing.tossTopup(...args)

export const billingTossTopupConfirm = (...args: Parameters<Api['billing']['tossTopupConfirm']>) => api.billing.tossTopupConfirm(...args)

export const billingTossCancel = (...args: Parameters<Api['billing']['tossCancel']>) => api.billing.tossCancel(...args)

export const billingLedger = (...args: Parameters<Api['billing']['ledger']>) => api.billing.ledger(...args)

export const calendarEvents = (...args: Parameters<Api['calendar']['events']>) => api.calendar.events(...args)

export const calendarCreate = (body: Parameters<Api['calendar']['create']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['calendar']['create']>>>('calendar/events', body)

export const integrationsGoogle = (...args: Parameters<Api['integrations']['google']>) => api.integrations.google(...args)

export const companiesAcceptInvite = (token: string) =>
  sameKeyPost<void>(`companies/invites/${encodeURIComponent(token)}/accept`, undefined)

export const companiesInvite = (email: string) => sameKeyPost<void>('companies/me/invites', { email })

export const companiesInvitePreview = (...args: Parameters<Api['companies']['invitePreview']>) => api.companies.invitePreview(...args)

export const companiesInvites = (...args: Parameters<Api['companies']['invites']>) => api.companies.invites(...args)

export const companiesResendInvite = (id: string) =>
  sameKeyData<Awaited<ReturnType<Api['companies']['resendInvite']>>>(`companies/me/invites/${id}/resend`, undefined)

export const companiesCancelInvite = (...args: Parameters<Api['companies']['cancelInvite']>) => api.companies.cancelInvite(...args)

export const companiesUpdate = (...args: Parameters<Api['companies']['update']>) => api.companies.update(...args)

export const companiesMe = (...args: Parameters<Api['companies']['me']>) => api.companies.me(...args)

export const companiesMembers = (...args: Parameters<Api['companies']['members']>) => api.companies.members(...args)

export const companiesRemoveMember = (...args: Parameters<Api['companies']['removeMember']>) => api.companies.removeMember(...args)

export const companiesTransferAdmin = (...args: Parameters<Api['companies']['transferAdmin']>) => api.companies.transferAdmin(...args)

export const companiesVerify = (body: Parameters<Api['companies']['verify']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['companies']['verify']>>>('companies/verify', body)

export const conversationsAttach = (id: string, form: FormData) =>
  sameKeyForm<Awaited<ReturnType<Api['conversations']['attach']>>>(`conversations/${id}/attachments`, form)

export const conversationsCreateEmployer = (body: Parameters<Api['conversations']['createEmployer']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['conversations']['createEmployer']>>>('conversations', { ...body, audience: 'EMPLOYER' })

export const conversationsDelete = (...args: Parameters<Api['conversations']['delete']>) => api.conversations.delete(...args)

export const conversationsList = (...args: Parameters<Api['conversations']['list']>) => api.conversations.list(...args)

export const conversationsRename = (...args: Parameters<Api['conversations']['rename']>) => api.conversations.rename(...args)

export const conversationsMessages = (...args: Parameters<Api['conversations']['messages']>) => api.conversations.messages(...args)

export const conversationsTurns = (...args: Parameters<Api['conversations']['turns']>) => api.conversations.turns(...args)

export async function* conversationsStream(...[id, body, signal]: Parameters<Api['conversations']['stream']>) {
  const path = `conversations/${id}/messages/stream`
  const { key } = slotFor(path, JSON.stringify(body))
  try {
    const options = { body, signal, idempotencyKey: key, headers: { Accept: 'text/event-stream' }, frames: true }
    const response = await http.raw('POST', path, options)
    if (!response.body) throw new ApiError('empty stream', 'NETWORK_ERROR', 0)
    for await (const event of readEvents<StreamEvent>(response.body, signal)) {
      dropSlot(path)
      yield event
    }
  } catch (error) {
    if (signal?.aborted || (error instanceof ApiError && !unanswered(error))) dropSlot(path)
    throw error
  }
}

export const conversationsFollow = (...args: Parameters<Api['conversations']['follow']>) => api.conversations.follow(...args)

export const conversationsCancel = (...args: Parameters<Api['conversations']['cancel']>) => api.conversations.cancel(...args)

export const conversationsResolveApproval = (...args: Parameters<Api['conversations']['resolveApproval']>) =>
  api.conversations.resolveApproval(...args)

export const meAcceptOffer = (id: string, reply?: string) =>
  sameKeyData<Awaited<ReturnType<Api['me']['acceptOffer']>>>(`me/offers/${id}/accept`, reply ? { reply } : {})

export const meAddLink = (body: Parameters<Api['me']['addLink']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['me']['addLink']>>>('me/links', body)

export const meArchiveOffer = (...args: Parameters<Api['me']['archiveOffer']>) => api.me.archiveOffer(...args)

export const meBlockUser = (...args: Parameters<Api['me']['blockUser']>) => api.me.blockUser(...args)

export const meBookmarks = (...args: Parameters<Api['me']['bookmarks']>) => api.me.bookmarks(...args)

export const meBlocks = (...args: Parameters<Api['me']['blocks']>) => api.me.blocks(...args)

export const meCommentedPosts = (...args: Parameters<Api['me']['commentedPosts']>) => api.me.commentedPosts(...args)

export const meContact = (...args: Parameters<Api['me']['contact']>) => api.me.contact(...args)

export const meVerifyContactPhone = (body: Parameters<Api['me']['verifyContactPhone']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['me']['verifyContactPhone']>>>('me/contact/phone', body)

export const meSendContactEmail = (...args: Parameters<Api['me']['sendContactEmail']>) => api.me.sendContactEmail(...args)

export const meVerifyContactEmail = (email: string, code: string) =>
  sameKeyData<Awaited<ReturnType<Api['me']['verifyContactEmail']>>>('me/contact/email', { email, code })

export const meConsents = (...args: Parameters<Api['me']['consents']>) => api.me.consents(...args)

export const mePatchConsents = (...args: Parameters<Api['me']['patchConsents']>) => api.me.patchConsents(...args)

export const meDeclineOffer = (id: string) =>
  sameKeyData<Awaited<ReturnType<Api['me']['declineOffer']>>>(`me/offers/${id}/decline`, undefined)

export const meDeleteAccount = (...args: Parameters<Api['me']['deleteAccount']>) => api.me.deleteAccount(...args)

export const meFollows = (...args: Parameters<Api['me']['follows']>) => api.me.follows(...args)

export const meLinks = (...args: Parameters<Api['me']['links']>) => api.me.links(...args)

export const meOffer = (...args: Parameters<Api['me']['offer']>) => api.me.offer(...args)

export const meOfferMessages = (...args: Parameters<Api['me']['offerMessages']>) => api.me.offerMessages(...args)

export const meOffers = (...args: Parameters<Api['me']['offers']>) => api.me.offers(...args)

export const mePosts = (...args: Parameters<Api['me']['posts']>) => api.me.posts(...args)

export const meProfile = (...args: Parameters<Api['me']['profile']>) => api.me.profile(...args)

export const meReadNotifications = (...args: Parameters<Api['me']['readNotifications']>) => api.me.readNotifications(...args)

export const meReportOffer = (id: string, reason?: string) =>
  sameKeyPost<void>(`me/offers/${id}/report`, reason ? { reason } : {})

export const meSendOfferMessage = (...[id, body]: Parameters<Api['me']['sendOfferMessage']>) =>
  sameKeyData<Awaited<ReturnType<Api['me']['sendOfferMessage']>>>(`me/offers/${id}/messages`, { body })

export const meSettings = (...args: Parameters<Api['me']['settings']>) => api.me.settings(...args)

export const meUnarchiveOffer = (...args: Parameters<Api['me']['unarchiveOffer']>) => api.me.unarchiveOffer(...args)

export const meUpdateTerms = (...args: Parameters<Api['me']['updateTerms']>) => api.me.updateTerms(...args)

export const meUpdateProfile = (...args: Parameters<Api['me']['updateProfile']>) => api.me.updateProfile(...args)

export const meUpdateSettings = (...args: Parameters<Api['me']['updateSettings']>) => api.me.updateSettings(...args)

export const meUnblockUser = (...args: Parameters<Api['me']['unblockUser']>) => api.me.unblockUser(...args)

export const meNotice = (...args: Parameters<Api['me']['notice']>) => api.me.notice(...args)
export const meWebNotifications = (...args: Parameters<Api['me']['webNotifications']>) => api.me.webNotifications(...args)

export const postingsApplicant = (...args: Parameters<Api['postings']['applicant']>) => api.postings.applicant(...args)

export const postingsApplicantFile = (...args: Parameters<Api['postings']['applicantFile']>) => api.postings.applicantFile(...args)

export const postingsApplicantCounts = (...args: Parameters<Api['postings']['applicantCounts']>) => api.postings.applicantCounts(...args)

export const postingsApplicants = (...args: Parameters<Api['postings']['applicants']>) => api.postings.applicants(...args)

export const postingsApply = (...args: Parameters<Api['postings']['apply']>) => api.postings.apply(...args)

export const postingsBookmark = (...args: Parameters<Api['postings']['bookmark']>) => api.postings.bookmark(...args)

export const postingsClose = (...args: Parameters<Api['postings']['close']>) => api.postings.close(...args)

export const postingsCreate = (body: Parameters<Api['postings']['create']>[0]) =>
  sameKeyData<Awaited<ReturnType<Api['postings']['create']>>>('postings', body)

export const postingsFit = (id: string, documentId: string) =>
  sameKeyData<Awaited<ReturnType<Api['postings']['fit']>>>(`postings/${id}/fit`, { documentId })

export const postingsGet = (...args: Parameters<Api['postings']['get']>) => api.postings.get(...args)

export const postingsList = (...args: Parameters<Api['postings']['list']>) => api.postings.list(...args)

export const postingsLocations = (...args: Parameters<Api['postings']['locations']>) => api.postings.locations(...args)

export const postingsMine = (...args: Parameters<Api['postings']['mine']>) => api.postings.mine(...args)

export const postingsSetApplicantStage = (...args: Parameters<Api['postings']['setApplicantStage']>) => api.postings.setApplicantStage(...args)

export const postingsUnbookmark = (...args: Parameters<Api['postings']['unbookmark']>) => api.postings.unbookmark(...args)

export const postingsUpdate = (...args: Parameters<Api['postings']['update']>) => api.postings.update(...args)

export const postsComment = (...[id, body, parentId]: Parameters<Api['posts']['comment']>) =>
  sameKeyData<Awaited<ReturnType<Api['posts']['comment']>>>(`posts/${id}/comments`, { body, parentId })

export const postsComments = (...args: Parameters<Api['posts']['comments']>) => api.posts.comments(...args)

export const postsCreate = (...[body]: Parameters<Api['posts']['create']>) =>
  sameKeyData<Awaited<ReturnType<Api['posts']['create']>>>('posts', body)

export const postsDelete = (...args: Parameters<Api['posts']['delete']>) => api.posts.delete(...args)

export const postsDeleteComment = (...args: Parameters<Api['posts']['deleteComment']>) => api.posts.deleteComment(...args)

export const postsGet = (...args: Parameters<Api['posts']['get']>) => api.posts.get(...args)

export const postsList = (...args: Parameters<Api['posts']['list']>) => api.posts.list(...args)

export const profilesFollow = (...args: Parameters<Api['profiles']['follow']>) => api.profiles.follow(...args)

export const profilesGet = (...args: Parameters<Api['profiles']['get']>) => api.profiles.get(...args)

export const profilesList = (...args: Parameters<Api['profiles']['list']>) => api.profiles.list(...args)

export const profilesOffer = (...[userId, body]: Parameters<Api['profiles']['offer']>) =>
  sameKeyData<Awaited<ReturnType<Api['profiles']['offer']>>>(`profiles/${userId}/offer`, body)

export const profilesUnfollow = (...args: Parameters<Api['profiles']['unfollow']>) => api.profiles.unfollow(...args)

export const sourcesList = (...args: Parameters<Api['sources']['list']>) => api.sources.list(...args)

export const sourcesUpload = (form: FormData) => sameKeyForm<Awaited<ReturnType<Api['sources']['upload']>>>('sources', form)

export const sourcesRemove = (...args: Parameters<Api['sources']['remove']>) => api.sources.remove(...args)

export const sourcesContent = (...args: Parameters<Api['sources']['content']>) => api.sources.content(...args)

export const documentsGet = (...args: Parameters<Api['documents']['get']>) => api.documents.get(...args)

export const documentsExportFile = (...args: Parameters<Api['documents']['exportFile']>) => api.documents.exportFile(...args)

export const documentsRename = (id: string, title: string) =>
  atDocumentRevision(api.documents, id, (revision) => api.documents.rename(id, revision, title))

export const documentsArchive = (id: string) =>
  atDocumentRevision(api.documents, id, (revision) => api.documents.archive(id, revision))

export const documentsRestore = (id: string, revision: number) =>
  atDocumentRevision(api.documents, id, (next) => api.documents.restore(id, next), revision)

export const meDeleteLink = (...args: Parameters<Api['me']['deleteLink']>) => api.me.deleteLink(...args)

export const meRestoreLink = (...args: Parameters<Api['me']['restoreLink']>) => api.me.restoreLink(...args)

export const uploadsImage = (...args: Parameters<Api['uploads']['image']>) =>
  api.uploads.image(...args).catch((error: unknown) => {
    notePictureRefusal(error)
    throw error
  })

export const meUnreadNotifications = () => http.get<{ data: { count: number } }>('me/notifications/unread').then((answer) => answer.data.count)

export const meContentReport = (body: { targetType: 'post' | 'comment' | 'user'; targetId: string; reason: string; note?: string }) =>
  sameKeyPost<unknown>('me/content-reports', body)

export const postsEdit = (id: string, changes: object) => http.patch<unknown>(`posts/${id}`, { body: changes })

export const postsEditComment = (id: string, commentId: string, body: string) => http.patch<unknown>(`posts/${id}/comments/${commentId}`, { body: { body } })
