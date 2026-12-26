import { APPLY_CONSENT, LEGAL_VERSION, searchHangul } from '@push/shared'
import { sessionStore } from '@web/core/session/session'
import { isWebView } from '@web/core/utils/bridge'
import { LEGAL_VERSION_14 } from '@web/core/api/legal-versions'
import { APP_PROFILES, HUB_PROFILES, LISTINGS, SEARCH_BOARDS } from './fixtures'
import { handleBilling, handleContact, handleInvite, handleInviteSignup, handleOAuth, handlePhone, newPasswordRefusal, setFlag, switchResponse, tokenExpired } from './account'
import { handleEmployerChat } from './chat'
import { handleCommunity } from './community'
import { APP_VIEWER_ID, MEMBER_EMAIL, MEMBER_USER, REPEAT_MARK, TAKEN_EMAILS, allSources, catalogPage, companyRecord, detailFor, failure, feed, filteredPostings, hubProfiles, json, libraryItem, listings, loginPersona, matches, mockSession, mockSwitch, ownedPostingResponse, persona, present, profileById, readJson, routeTail, sentPost, signedOf, withFlags } from './core'
import { refusal } from './refusals'
import { handleEmployerPostings } from './postings'

export { MOCK_SWITCHES, loginPersona, mockFit, mockPersona, mockSession, mockSwitch, setMockPersona, setMockSwitches } from './core'
export type { MockPersona, PostingView } from './core'
export { queueBusyBody } from './chat'

let signupEmail = ''

const answers = new Map<string, { sent: string; status: number; body: string }>()

export const mockFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(input instanceof Request ? input.headers : init?.headers)
  const key = headers.get('Idempotency-Key')
  const sent = typeof init?.body === 'string' ? init.body : ''
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!key || url.endsWith('/stream')) return answer(input, init)
  const slot = `${key} ${url}`
  const first = answers.get(slot)
  if (first) {
    if (first.sent !== sent) return failure(409, 'IDEMPOTENCY_CONFLICT', 'idempotency key conflict')
    return new Response(first.body || null, { status: first.status, headers: first.body ? { 'Content-Type': 'application/json' } : {} })
  }
  const response = await answer(input, init)
  if (response.ok) answers.set(slot, { sent, status: response.status, body: await response.clone().text() })
  return response
}

export const signedFetch = (input: Parameters<typeof mockFetch>[0], init?: RequestInit) =>
  mockFetch(input, init?.method && init.method !== 'GET' ? { ...init, headers: { Authorization: 'Bearer mock-access', ...init.headers } } : init)

const answer: typeof fetch = async (input, init) => {
  const requestUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const url = new URL(requestUrl, typeof location === 'undefined' ? 'http://localhost' : location.href)
  const pathname = url.pathname
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const signed = signedOf(input, init)
  await new Promise((resolve) => setTimeout(resolve, import.meta.env.MODE === 'test' ? 0 : 250))
  const tail = routeTail(pathname)
  const switched = (await switchResponse(method, tail, url, input, init)) ?? handlePhone(method, tail)
  if (switched) return switched
  const refused = await refusal(method, pathname, signed, input, init)
  if (refused) return refused
  if (method === 'GET' && tail === '/legal') {
    const released = mockSwitch('legal-14')
    const version = released ? LEGAL_VERSION_14 : LEGAL_VERSION
    const effectiveOn = released ? '2027-02-20' : '2027-01-20'
    const document = (path: string, documentVersion: string = version, documentDate: string = effectiveOn) => ({
      version: documentVersion,
      effectiveOn: documentDate,
      url: `https://push.devcyjoon.tech${path}/${documentVersion}`,
    })
    return json(200, {
      data: {
        version,
        effectiveOn,
        documents: {
          termsOfService: document('/terms'),
          privacyPolicy: document('/privacy'),
          privacyConsent: document('/privacy-consent'),
          marketingConsent: document('/marketing-consent'),
          paidTerms: document('/paid-terms', LEGAL_VERSION, '2027-01-20'),
        },
        previous: released
          ? {
              version: LEGAL_VERSION,
              effectiveOn: '2027-01-20',
              termsOfServiceUrl: `https://push.devcyjoon.tech/terms/${LEGAL_VERSION}`,
              privacyPolicyUrl: `https://push.devcyjoon.tech/privacy/${LEGAL_VERSION}`,
            }
          : null,
      },
    })
  }
  const auth = (await handleOAuth(method, tail, url)) ?? (await handleInvite(method, tail)) ?? (await handleInviteSignup(method, tail, input, init))
  if (auth) return auth
  const contactResponse = await handleContact(method, tail, input, init)
  if (contactResponse) return contactResponse
  const billing = await handleBilling(method, pathname, input, init)
  if (billing) return billing
  const employerChat = await handleEmployerChat(method, url, pathname, input, init)
  if (employerChat) return employerChat
  const employerPosting = await handleEmployerPostings(method, url, pathname, input, init)
  if (employerPosting) return employerPosting
  if (method === 'GET' && !signed && (/^\/(posts|profiles)(\/|$)/.test(tail) || (tail === '/search' && url.searchParams.get('type') !== 'postings'))) {
    return json(401, { error: { code: 'UNAUTHENTICATED', message: 'missing bearer token', userMessage: '다시 로그인해 주세요', requestId: 'mock', details: null } })
  }
  if (method === 'GET' && pathname.endsWith('/postings/locations')) {
    const counts = new Map<string, number>()
    for (const item of listings) counts.set(item.location, (counts.get(item.location) ?? 0) + 1)
    return json(200, { data: [...counts].map(([location, count]) => ({ location, count })) })
  }
  const bookmarkMatch = pathname.match(/\/postings\/([^/]+)\/bookmark$/)
  if (bookmarkMatch && (method === 'POST' || method === 'DELETE')) {
    setFlag(bookmarkMatch[1] ?? '', { bookmarked: method === 'POST' })
    return new Response(null, { status: 204 })
  }
  const applyMatch = pathname.match(/\/postings\/([^/]+)\/apply$/)
  if (applyMatch && method === 'POST') {
    const id = (applyMatch[1] ?? '').split(REPEAT_MARK)[0] ?? ''
    const item = listings.find((row) => row.id === id)
    if (item?.isSample) return failure(409, 'SAMPLE_POSTING', '예시 공고예요')
    if (item?.applicationWithdrawn) {
      return failure(409, 'APPLICATION_WITHDRAWN', '지원을 취소한 공고예요')
    }
    const payload = await readJson(input, init)
    const consent = payload.companyConsent as { agreed?: unknown; version?: unknown } | undefined
    if (consent?.agreed !== true) {
      return failure(403, 'APPLY_CONSENT_REQUIRED', '기업 제공 동의가 필요해요', { version: APPLY_CONSENT.version })
    }
    if (consent.version !== APPLY_CONSENT.version) {
      return failure(400, 'VALIDATION_ERROR', '동의 문구 버전을 확인해 주세요', { field: 'companyConsent.version' })
    }
    const sourceIds = Array.isArray(payload.sourceIds) ? payload.sourceIds.map(String) : []
    const removed = allSources().find(
      (source) => sourceIds.includes(source.id) && source.originalRemovedReason === 'RESIDENT_NUMBER',
    )
    if (removed) {
      return failure(409, 'FILE_ORIGINAL_REMOVED', '원본 파일이 없어요', { sourceId: removed.id })
    }
    const unchecked = allSources().find(
      (source) => sourceIds.includes(source.id) && source.textQuality === 'UNKNOWN',
    )
    if (unchecked) {
      return failure(409, 'FILE_NOT_CHECKED', '파일을 확인하고 있어요', { sourceId: unchecked.id })
    }
    setFlag(id, { applied: true })
    const now = new Date().toISOString()
    return json(200, {
      data: {
        id: 'app-1',
        revision: 1,
        jobId: id,
        company: item?.company ?? LISTINGS[0]!.company,
        title: item?.title ?? LISTINGS[0]!.title,
        stage: 'APPLIED',
        appliedAt: now,
        createdAt: now,
        companyConsent: { version: APPLY_CONSENT.version, agreedAt: now },
      },
    })
  }
  if (method === 'GET' && /\/postings\/?$/.test(pathname)) return json(200, catalogPage(url, filteredPostings(url, signed)))
  if (method === 'GET' && /\/search\/?$/.test(pathname)) {
    const q = url.searchParams.get('q') ?? ''
    const type = url.searchParams.get('type') ?? 'postings'
    const board = SEARCH_BOARDS[q.trim()]
    if (type === 'people') {
      const data = board
        ? board.peopleIds.map(profileById)
        : searchHangul(hubProfiles, q, (item) => [item.displayName, item.headline]).map((row) => withFlags(row.item))
      const cards = data.map(({ following: _following, offered: _offered, ...card }) => card)
      return json(200, { data: cards, page: { nextCursor: null, hasMore: false, total: board?.people ?? data.length } })
    }
    if (type === 'posts') {
      const data = searchHangul(feed, q, (item) => [item.title, item.body]).map((row) => row.item)
      return json(200, { data: data.map(sentPost), page: { nextCursor: null, hasMore: false, total: board?.posts ?? data.length } })
    }
    const found = board
      ? board.postingIds.flatMap((id) => listings.filter((item) => item.id === id))
      : q.trim()
        ? searchHangul(listings, q, (item) => [item.company, item.title]).map((row) => row.item)
        : listings
    const data = found.map((item) => present(item, signed))
    return json(200, { data, page: { nextCursor: null, hasMore: false, total: board?.postings ?? data.length } })
  }
  if (method === 'GET' && /\/sources\/?$/.test(pathname)) {
    const kind = url.searchParams.get('kind')
    const data = kind === 'AI' ? [] : allSources().map(libraryItem)
    return json(200, { data, page: { nextCursor: null, hasMore: false } })
  }
  if (method === 'GET' && /\/postings\/[^/]+$/.test(pathname)) {
    const id = decodeURIComponent(pathname.match(/\/postings\/([^/]+)$/)?.[1] ?? '').split(REPEAT_MARK)[0] ?? ''
    const listed = listings.find((item) => item.id === id)
    if (listed) return json(200, { data: detailFor(listed, signed) })
    const owned = ownedPostingResponse(id)
    if (owned) return owned
    return json(404, { error: { code: 'NOT_FOUND', message: '공고를 찾지 못했어요' } })
  }
  if (method === 'GET' && /\/profiles\/[^/]+$/.test(pathname)) {
    const id = pathname.match(/\/profiles\/([^/]+)$/)?.[1] ?? HUB_PROFILES[0]!.userId
    const app = isWebView() ? APP_PROFILES[id === APP_VIEWER_ID ? 'me' : id] : undefined
    const profile = app ? withFlags(app) : profileById(id)
    return json(200, { data: { blocked: false, verifiedCompany: null, ...profile } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/signup')) {
    const payload = await readJson(input, init)
    const email = String(payload.email ?? '')
    if (TAKEN_EMAILS.includes(email)) {
      return json(409, {
        error: { code: 'EMAIL_TAKEN', message: 'taken', details: { accountType: 'PERSONAL' } },
      })
    }
    signupEmail = email
    return json(202, { data: { cooldownSeconds: 60, expiresAt: new Date(Date.now() + 600_000).toISOString() } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/signup/code')) {
    const payload = await readJson(input, init)
    if (String(payload.code ?? '') === '000000') {
      return json(400, { error: { code: 'EMAIL_CODE_INVALID', message: 'code', details: { attemptsLeft: 4 } } })
    }
    return json(200, { data: { token: signupEmail.startsWith('employer') ? 'employer' : 'mock-signup' } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/signup/business')) {
    const payload = await readJson(input, init)
    return json(200, { data: { bNo: String(payload.bNo ?? ''), name: String(payload.bNm ?? ''), legalName: null } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/signup/phone/send')) {
    return json(202, { data: { cooldownSeconds: 168, expiresAt: new Date(Date.now() + 180_000).toISOString() } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/signup/phone')) {
    const payload = await readJson(input, init)
    return json(200, { data: { phone: String(payload.phone ?? '') } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/login')) {
    const payload = await readJson(input, init)
    const email = String(payload.email ?? '')
    const password = String(payload.password ?? '')
    if (password.length < 8 || password.includes('wrong') || email === 'bad@push.app') {
      return json(401, { error: { code: 'INVALID_CREDENTIALS', message: 'no' } })
    }
    if (email === 'unverified@push.app') {
      return json(403, { error: { code: 'EMAIL_NOT_VERIFIED', message: 'unverified' } })
    }
    return json(200, { data: mockSession(loginPersona(email)) })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/verify')) {
    const payload = await readJson(input, init)
    const token = String(payload.token ?? '')
    if (token === 'bad') return json(401, { error: { code: 'UNAUTHENTICATED', message: 'bad' } })
    if (String(payload.password ?? '').length < 8) {
      return json(400, { error: { code: 'VALIDATION_ERROR', message: 'password', details: { field: 'password' } } })
    }
    const refused = newPasswordRefusal(String(payload.password), signupEmail)
    if (refused) return refused
    const kind = token === 'employer' || signupEmail.startsWith('employer') ? 'employer-new' : 'personal'
    return json(200, { data: mockSession(kind) })
  }
  if (method === 'GET' && /\/auth\/email\/password-reset\/[^/]+$/.test(pathname)) {
    return mockSwitch('pw-reset-expired') ? tokenExpired(MEMBER_EMAIL) : json(200, { data: { email: MEMBER_EMAIL } })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/password-reset/confirm')) {
    const refused = newPasswordRefusal(String((await readJson(input, init)).password), MEMBER_EMAIL)
    if (refused) return refused
    return new Response(null, { status: 204 })
  }
  if (method === 'POST' && matches(pathname, '/auth/email/password-reset')) {
    return new Response(null, { status: 202 })
  }
  if (method === 'GET' && matches(pathname, '/auth/me')) {
    const user = sessionStore.load()?.user
    const record = companyRecord()
    return json(200, {
      data: {
        id: user?.id ?? 'u1',
        displayName: user?.displayName ?? '김서준',
        locale: user?.locale ?? 'ko',
        createdAt: '2026-10-01T00:00:00.000Z',
        accountType: user?.accountType ?? 'PERSONAL',
        companyId: record?.company.id ?? user?.companyId ?? null,
        companyRole: record?.company.role ?? user?.companyRole ?? null,
        email: user?.id === MEMBER_USER.id ? MEMBER_USER.email : user?.accountType === 'EMPLOYER' ? MEMBER_EMAIL : 'seojun.kim@gmail.com',
        provider: user?.accountType === 'EMPLOYER' ? 'email' : 'google',
      },
    })
  }
  if (method === 'POST' && matches(pathname, '/auth/logout')) return new Response(null, { status: 204 })
  if (method === 'POST' && matches(pathname, '/auth/refresh')) {
    return json(200, { data: sessionStore.load() ?? mockSession(persona ?? 'personal') })
  }
  const community = await handleCommunity(method, url, pathname, input, init)
  if (community) return community
  return json(404, { error: { code: 'NOT_FOUND', message: `mock: ${pathname}` } })
}
