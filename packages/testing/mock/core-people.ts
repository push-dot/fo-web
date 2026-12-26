import type { Application, Comment, Consent, GoogleIntegration, Offer, OfferMessage, Post, Profile, Settings, UserLink, WebNotification } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { APPLICATIONS, BLOCK_SEEDS, CALENDAR_EVENTS, CANT_SEND_REPLY, COMMENT_THREADS, EMPLOYER_NOTICES, FEED, HUB_PROFILES, ME_PROFILE, MY_FOLLOWS, MY_POSTS, OFFER_THREADS, RECEIVED_OFFERS, SEED_LINKS, SEED_NOTICES, SEED_SOURCES, SENT_OFFERS, type SeedSource } from './fixtures'
import { mockSwitch, failure } from './core-session'
import { employerPersona } from './core-company'

export let links: UserLink[] = SEED_LINKS.map((item) => ({ ...item }))

export const hubProfiles: Profile[] = HUB_PROFILES.map((item) => ({ ...item }))

export const socialFlags = new Map<string, { following: boolean; offered: boolean }>(MY_FOLLOWS.map((id) => [id, { following: true, offered: false }]))

export const withFlags = (item: Profile): Profile => {
  const flag = socialFlags.get(item.userId)
  return { ...item, following: flag?.following ?? false, offered: flag?.offered ?? false }
}

export const profileById = (id: string): Profile =>
  withFlags(hubProfiles.find((item) => item.userId === id) ?? { ...HUB_PROFILES[0]!, userId: id })

export let meProfile: Profile = { ...ME_PROFILE }

export let feed: Post[] = FEED.map((item) => ({ ...item }))

export const myPosts: Post[] = MY_POSTS.map((item) => ({ ...item }))

const sentAuthor = (author: Post['author']) => ({ logoUrl: null, verifiedCompany: null, employer: false, companyName: null, ...author })
export const sentPost = (post: Post) => ({ saved: false, editedAt: null, hidden: false, ...post, author: sentAuthor(post.author) })
export const sentComment = (comment: Comment) => ({ deleted: false, editedAt: null, hidden: false, ...comment, author: sentAuthor(comment.author) })

export const postById = (id: string) => feed.find((item) => item.id === id) ?? myPosts.find((item) => item.id === id)

export const commentThreads = new Map<string, Comment[]>(COMMENT_THREADS.map(([id, list]) => [id, list.map((item) => ({ ...item }))]))

export let receivedOffers: Offer[] = RECEIVED_OFFERS.map((item) => ({ ...item }))

export let sentOffers: Offer[] = SENT_OFFERS.map((item) => ({ ...item }))

export const offerThreads = new Map<string, OfferMessage[]>(OFFER_THREADS.map(([id, list]) => [id, list.map((item) => ({ ...item }))]))

export const offerById = (id: string) => receivedOffers.find((item) => item.id === id) ?? sentOffers.find((item) => item.id === id)

let notices: WebNotification[] = SEED_NOTICES.map((item) => ({ ...item }))
let employerNotices: WebNotification[] = EMPLOYER_NOTICES.map((item) => ({ ...item }))

export const noticeBox = () => (employerPersona() ? employerNotices : notices)
export const setNoticeBox = (next: WebNotification[]) => {
  if (employerPersona()) employerNotices = next
  else notices = next
}

export let settings: Settings = {
  notifyDeadline: true,
  notifyOffer: true,
  notifyComment: true,
  notifyAiDone: true,
  notifyApplicationStage: true,
  locale: 'ko',
  profilePublic: true,
  careerStatusVisibility: 'everyone',
  hideFromCurrentCompany: false,
  contactVisibility: 'accepted',
  defaultTone: 'as_is',
  allowAiReadMyFiles: false,
  aiAccessMode: 'AUTO',
}

export let consent: Consent = {
  referenceData: false,
  updatedAt: null,
  terms: {
    version: LEGAL_VERSION,
    age14At: '2026-10-01T00:00:00.000Z',
    serviceTermsAt: '2026-10-01T00:00:00.000Z',
    privacyAt: '2026-10-01T00:00:00.000Z',
    marketing: false,
    marketingAt: null,
    termsValid: true,
  },
  aiTransfer: { version: null, at: null, aiTransferValid: false },
  referenceConsent: { available: true, version: null, at: null, askAgain: false },
}
export const consentNow = (): Consent => {
  if (mockSwitch('signup-consent')) return { ...consent, terms: undefined }
  const current = mockSwitch('ai-transfer-on')
    ? { ...consent, aiTransfer: { version: '1.0', at: '2026-12-23T00:00:00.000Z', aiTransferValid: false } }
    : consent
  if (!current.terms) return current
  return { ...current, terms: { ...current.terms, termsValid: !mockSwitch('terms-again') } }
}

export const applications: Application[] = APPLICATIONS.map((item) => ({ ...item }))

export const calendarEvents = CALENDAR_EVENTS.map((item) => ({ ...item }))

export const seedSources: SeedSource[] = SEED_SOURCES.map((item) => ({ ...item }))

export const uploadedSources: SeedSource[] = []

const DELETED_SOURCE_ID = 'src-ai-toss'

export const allSources = () =>
  [...uploadedSources, ...seedSources].filter(
    (item) =>
      !(mockSwitch('docs-deleted') && item.id === DELETED_SOURCE_ID) &&
      (item.id !== 'src-removed' || mockSwitch('docs-removed')),
  )

export const removeSource = (id: string) => {
  for (const list of [uploadedSources, seedSources]) {
    const at = list.findIndex((item) => item.id === id)
    if (at >= 0) return list.splice(at, 1).length > 0
  }
  return false
}

export const documentRevisions = new Map<string, number>()
export const archivedDocs = new Map<string, { source: SeedSource; list: SeedSource[] }>()

export const pushDocument = (source: SeedSource, status = 'DRAFT') => ({
  id: source.id,
  revision: documentRevisions.get(source.id) ?? 1,
  title: source.fileName,
  kind: 'TAILORED',
  status,
  updatedAt: source.createdAt,
  applicationId: null,
  latestVersionId: `${source.id}-v1`,
  finalizedVersionId: null,
})

export const libraryItem = (source: SeedSource) => ({
  ...(source.company ? { company: source.company, postingTitle: source.postingTitle } : {}),
  id: source.id,
  fileName: source.fileName,
  mimeType: source.mimeType,
  size: source.size,
  pageCount: null,
  createdAt: source.createdAt ?? null,
  origin: source.kind === 'AI_MADE' ? 'AI' : 'UPLOAD',
  kind: source.kind ?? null,
  textQuality: source.textQuality ?? 'READABLE',
  originalRemovedReason: source.originalRemovedReason ?? null,
  maskedKinds: source.originalRemovedReason ? ['RESIDENT_NUMBER'] : [],
})

export const asStrings = (value: unknown) => (Array.isArray(value) ? value.map(String) : null)

export const asCareers = (value: unknown): Profile['careers'] | null => {
  if (!Array.isArray(value)) return null
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as Record<string, unknown>
    return [
      {
        company: String(row.company ?? ''),
        role: String(row.role ?? ''),
        startedOn: String(row.startedOn ?? ''),
        endedOn: row.endedOn == null || row.endedOn === '' ? null : String(row.endedOn),
        description: String(row.description ?? ''),
      },
    ]
  })
}

export const googleIntegration = (connected: boolean): GoogleIntegration => ({
  enabled: true,
  connected,
  scopes: [],
  gmailStatus: 'DISCONNECTED',
  calendarStatus: connected ? 'CONNECTED' : 'DISCONNECTED',
  lastSyncedAt: null,
})

type Block = { user: Offer['sender']; createdAt: string }

export let blocks: Block[] | null = null

export const blockList = () => (blocks ??= mockSwitch('blocks-list') ? BLOCK_SEEDS.map((item) => ({ ...item, user: { ...item.user } })) : [])

const CANT_SEND_OFFER = 'offer-1'

export const cantSend = (offerId: string) => mockSwitch('inbox-cant-send') && offerId === CANT_SEND_OFFER

export const respondedAt = new Map<string, string>([['offer-4', '2026-10-15T01:00:00.000Z']])

export const offerView = (offer: Offer) => {
  const blocked = blockList().some((item) => item.user.id === offer.sender.id || item.user.id === offer.recipient.id)
  return {
    archivedAt: null,
    ...offer,
    respondedAt: offer.status === 'SENT' ? null : (respondedAt.get(offer.id) ?? offer.readAt),
    canSend: offer.status === 'ACCEPTED' && !blocked && !cantSend(offer.id),
  }
}

export const failedReply = (offerId: string) => ({
  ...CANT_SEND_REPLY,
  offerId,
  sender: { id: 'u1', displayName: meProfile.displayName, avatarUrl: null },
  status: 'FAILED',
})

export const adminOnly = () => failure(403, 'FORBIDDEN', '관리자만 할 수 있어요')

export const setSentOffers = (next: Offer[]) => {
  sentOffers = next
}
export const setFeed = (next: Post[]) => {
  feed = next
}
export const setLinks = (next: UserLink[]) => {
  links = next
}
export const setMeProfile = (next: Profile) => {
  meProfile = next
}
export const setSettings = (next: Settings) => {
  settings = next
}
export const setConsent = (next: Consent) => {
  consent = next
}
export const setBlocks = (next: Block[]) => {
  blocks = next
}
