import { companyPersona, failure, json, mockSwitch, persona, readForm, readJson, routeTail } from './core'

type Body = Record<string, unknown>
type Refusal = Response | null
type Rule = {
  account?: 'company' | 'employer'
  accountRefusal?: [number, string]
  accountFirst?: boolean
  body?: (body: Body) => boolean
  invalid?: number
  unknown?: boolean
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const text = (value: unknown) => typeof value === 'string' && value.length > 0
const email = (value: unknown) => text(value) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value as string)
const uuid = (value: unknown) => typeof value === 'string' && UUID.test(value)
const date = (value: unknown) => text(value) && !Number.isNaN(Date.parse(value as string))
const revision = (body: Body) => Number.isInteger(body.expectedRevision)
const oneOf = (values: string[], value: unknown) => value === undefined || value === null || values.includes(value as string)
const needs =
  (...keys: string[]) =>
  (body: Body) =>
    keys.every((key) => text(body[key]))

const notMember: Pick<Rule, 'account' | 'accountRefusal' | 'accountFirst'> = { account: 'company', accountRefusal: [404, 'NOT_FOUND'], accountFirst: true }
const employerOnly: Pick<Rule, 'account' | 'accountRefusal'> = { account: 'company', accountRefusal: [403, 'FORBIDDEN'] }

const RULES: [string, string, Rule][] = [
  ['POST', 'auth/email/login', { body: needs('email', 'password') }],
  ['POST', 'auth/email/signup', { body: (body) => email(body.email) }],
  ['POST', 'auth/email/signup/code', { body: (body) => email(body.email) && text(body.code) }],
  ['POST', 'auth/email/signup/business', { body: needs('token', 'bNo') }],
  ['POST', 'auth/email/verify', { body: needs('token', 'password') }],
  ['POST', 'auth/email/password-reset', { body: (body) => email(body.email) }],
  ['POST', 'auth/email/password-reset/confirm', { body: needs('token', 'password') }],
  ['POST', 'auth/exchange', { body: needs('code', 'codeVerifier') }],
  ['POST', 'auth/refresh', { body: needs('refreshToken') }],
  ['PATCH', 'me/settings', { body: (body) => oneOf(['ko', 'en'], body.locale), invalid: 422 }],
  ['PATCH', 'me/profile', { body: (body) => oneOf(['', 'dev', 'design', 'pm', 'marketing', 'sales', 'hr', 'finance', 'ops', 'data', 'etc'], body.jobCategory), invalid: 422 }],
  ['PUT', 'me/consents', { body: (body) => ['referenceData', 'aiTransfer', 'conversationMemory', 'marketing'].some((key) => typeof body[key] === 'boolean') }],
  ['PUT', 'me/consents/terms', { body: (body) => typeof body.marketing === 'boolean' || text(body.termsVersion) }],
  ['POST', 'me/links', { body: needs('url') }],
  ['DELETE', 'me/links/:id', { unknown: true }],
  ['POST', 'me/blocks', { body: (body) => text(body.userId), unknown: true }],
  ['POST', 'me/notifications/read', { body: (body) => body.all === true || Array.isArray(body.ids) }],
  ['POST', 'me/content-reports', { body: (body) => text(body.targetType) && body.targetType !== 'zz' && uuid(body.targetId) }],
  ['POST', 'me/contact/email/send', { body: (body) => email(body.email) }],
  ['POST', 'me/contact/email', { body: (body) => email(body.email) && text(body.code) }],
  ['POST', 'users/:id/follow', { unknown: true }],
  ['DELETE', 'users/:id/follow', { unknown: true }],
  ['POST', 'posts', { body: needs('category', 'title', 'body'), invalid: 422 }],
  ['DELETE', 'posts/:id', { unknown: true }],
  ['POST', 'postings/:id/bookmark', { unknown: true }],
  ['DELETE', 'postings/:id/bookmark', { unknown: true }],
  ['POST', 'postings/:id/apply', { unknown: true }],
  ['PATCH', 'applications/:id', { body: revision }],
  ['PATCH', 'documents/:id', { body: revision }],
  ['POST', 'documents/:id/archive', { body: revision }],
  ['POST', 'documents/:id/restore', { body: revision }],
  ['POST', 'calendar/events', { body: (body) => text(body.type) && text(body.title) && date(body.startsAt) && date(body.endsAt) }],
  ['PATCH', 'calendar/events/:id', { body: revision }],
  ['DELETE', 'calendar/events/:id', { body: revision }],
  ['POST', 'conversations', { body: (body) => (oneOf([''], body.title) || text(body.title)) && (!companyPersona(persona) || body.audience === 'EMPLOYER') }],
  ['PATCH', 'conversations/:id', { body: revision }],
  ['DELETE', 'conversations/:id', { unknown: true }],
  ['POST', 'conversations/:id/attachments', { unknown: true }],
  ['POST', 'conversations/:id/messages/stream', { body: (body) => text(body.text) && body.accessMode !== 'zz' }],
  ['POST', 'conversations/:id/approvals/:id', { body: needs('optionId') }],
  ['PATCH', 'companies/me', { ...notMember, body: (body) => Object.keys(body).every((key) => ['logoKey', 'intro', 'website', 'name', 'legalName', 'industry', 'size', 'address'].includes(key) && typeof body[key] !== 'number') }],
  ['POST', 'companies/verify', { ...employerOnly, account: 'employer', accountFirst: true, body: needs('bNo', 'startDt', 'pNm', 'bNm') }],
  ['POST', 'companies/me/invites', { ...notMember, body: (body) => email(body.email) }],
  ['POST', 'companies/me/invites/:id/resend', notMember],
  ['DELETE', 'companies/me/invites/:id', notMember],
  ['POST', 'companies/invites/:id/accept', { ...employerOnly, account: 'employer' }],
  ['DELETE', 'companies/me/members/:id', notMember],
  ['PATCH', 'companies/me/members/:id', { ...notMember, accountFirst: false, body: (body) => body.role === 'ADMIN' }],
  ['POST', 'postings', { ...employerOnly, body: needs('title') }],
  ['PATCH', 'postings/:id', { ...employerOnly, body: revision }],
  ['POST', 'postings/:id/close', { ...employerOnly, body: revision }],
  ['PATCH', 'postings/:id/applicants/:id', { body: needs('stage'), invalid: 422 }],
  ['POST', 'profiles/:id/offer', { account: 'company', accountFirst: true, accountRefusal: [403, 'COMPANY_NOT_VERIFIED'], body: needs('message'), unknown: true }],
]

const ACCOUNTS = { company: () => companyPersona(persona), employer: () => mockSwitch('invite-other-account') || (persona !== null && persona !== 'personal') }

const PATTERNS = RULES.map(([method, path, rule]) => ({ method, rule, pattern: new RegExp(`^/${path.replaceAll(':id', '([^/]+)')}$`) }))

const UPLOADS = /^\/(sources|uploads\/images)$/
const CODES: Record<number, string> = { 400: 'VALIDATION_ERROR', 422: 'VALIDATION_ERROR' }

const signedOut = () => json(401, { error: { code: 'UNAUTHENTICATED', message: 'missing bearer token', userMessage: '다시 로그인해 주세요', requestId: 'mock', details: null } })
const notFound = () => failure(404, 'NOT_FOUND', 'resource not found')

const badToken = (tail: string, body: Body): Refusal => {
  if (tail === '/auth/refresh' && body.refreshToken === 'bad') return failure(401, 'REFRESH_REVOKED', 'refresh token is revoked')
  const sent = tail === '/auth/exchange' ? body.code : body.token
  return tail.startsWith('/auth/') && sent === 'bad' ? failure(401, 'UNAUTHENTICATED', 'invalid token') : null
}

export const refusal = async (method: string, pathname: string, signed: boolean, input: RequestInfo | URL, init?: RequestInit): Promise<Refusal> => {
  if (method === 'GET') return null
  const tail = routeTail(pathname)
  if (!signed && !tail.startsWith('/auth/')) return signedOut()
  if (method === 'POST' && UPLOADS.test(tail)) {
    const form = await readForm(input, init)
    return form?.get('file') || mockSwitch('docs-unreadable') ? null : failure(400, 'VALIDATION_ERROR', 'file required')
  }
  const found = PATTERNS.find((item) => item.method === method && item.pattern.test(tail))
  if (!found) return null
  const { rule, pattern } = found
  const ids = pattern.exec(tail)?.slice(1) ?? []
  const body = (await readJson(input, init)) as Body
  const wrongAccount = rule.account !== undefined && !ACCOUNTS[rule.account]()
  const account = () => (wrongAccount ? failure(...(rule.accountRefusal ?? [403, 'FORBIDDEN']), 'not allowed for this account') : null)
  if (rule.accountFirst && wrongAccount) return account()
  if (rule.body && !rule.body(body)) return failure(rule.invalid ?? 400, CODES[rule.invalid ?? 400] ?? 'VALIDATION_ERROR', 'invalid request body')
  const token = badToken(tail, body)
  if (token) return token
  if (rule.unknown && [...ids, body.userId].some(uuid)) return notFound()
  return account()
}
