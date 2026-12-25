// Reads every GET the web uses from staging and from the fake server and compares the shapes, never the values.
// Then sends writes that must be refused and compares status and error code. Phone codes, payments and account
// deletion are never called, and applying is only tried with a body the server cannot accept.
// PUSH_STAGING_ACCOUNTS=<json with person and members[] {email,password,role}> node scripts/compare-fake.mjs [--all]
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const REAL = 'https://push-be-staging.youngjoon568.workers.dev/api/v1'
const FAKE = 'https://push-be.youngjoon568.workers.dev/api/v1'
// 6 at a time and about 90 reads stay far under push-be's 600 a minute for a user and 60 for a guest address.
const PARALLEL = 6
const ENUM_KEYS = /^(status|stage|type|kind|role|plan|jobCategory|employmentType|category|origin|audience|careerStatus|source|textQuality|provider|accountType|companyRole|subscriptionStatus|locale|profileSource|draftSource)$/

// Fields push-be sends that neither the web nor the client's types read, so the fake server leaves them out.
const UNREAD = [
  /^\.data\.(plan|conversationMemory|changeNotice|consentRequired|consentVersion|sourceBundleId|topupMicroCredits|usageByBot)$/,
  /^\.data(\[\])?\.(contact|imported|nextActionAt|notes|postingId|sourceUrl|stageEnteredAt|updatedAt|companyConsent)$/,
]
// push-be sends these only when they are set, so the staging account may have none.
const OPTIONAL = [/^\.data(\[\])?\.fitScore$/]
// workConditions holds whatever labels the company typed.
const FREE_MAPS = new Set(['workConditions'])

const formatOf = (text) =>
  text === '' ? 'empty'
    : /^\d{4}-\d\d-\d\d$/.test(text) ? 'date'
      : /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(text) ? (text.includes('.') ? 'datetime.msZ' : 'datetimeZ')
        : /^\d{4}-\d\d-\d\dT/.test(text) ? 'datetime+offset'
          : /^\d{4}-\d\d-\d\d /.test(text) ? 'datetime-space'
            : /^https?:\/\//.test(text) ? 'absolute-url'
              : /^\/api\//.test(text) ? 'api-path'
                : 'text'

const kindOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value)

/** path -> what was seen there. `of` counts the parent objects, so a field missing in some of them shows. */
const shapeOf = (body) => {
  const seen = new Map()
  const at = (path) => seen.get(path) ?? seen.set(path, { kinds: new Set(), formats: new Set(), values: new Set(), count: 0 }).get(path)
  const walk = (value, path, key) => {
    const node = at(path)
    const kind = kindOf(value)
    node.count += 1
    node.kinds.add(kind)
    if (kind === 'string') {
      node.formats.add(formatOf(value))
      if (ENUM_KEYS.test(key) && /^[A-Za-z][\w-]{0,30}$/.test(value)) node.values.add(value)
    }
    if (kind === 'array') value.forEach((item) => walk(item, `${path}[]`, key))
    if (kind === 'object' && !FREE_MAPS.has(key)) for (const [name, item] of Object.entries(value)) walk(item, `${path}.${name}`, name)
  }
  walk(body, '', '')
  return seen
}

const parentOf = (path) => path.replace(/(\[\]|\.[^.[\]]+)$/, '')
const list = (set) => [...set].sort().join('|')

/** [level, path, sentence]; level 'DIFF' fails the run, 'note' depends on the data of the two sides. */
const compare = (real, fake) => {
  const found = []
  const realShape = shapeOf(real)
  const fakeShape = shapeOf(fake)
  for (const path of new Set([...realShape.keys(), ...fakeShape.keys()])) {
    const a = realShape.get(path)
    const b = fakeShape.get(path)
    if (!a || !b) {
      const parent = parentOf(path)
      const both = realShape.get(parent)?.kinds.has(path.endsWith('[]') ? 'array' : 'object') && fakeShape.get(parent)?.kinds.has(path.endsWith('[]') ? 'array' : 'object')
      if (!both || (a ? UNREAD : OPTIONAL).some((pattern) => pattern.test(path))) continue
      if (path.endsWith('[]')) found.push(['note', parent, `list is empty on ${a ? 'the fake server' : 'staging'}, items not compared`])
      else found.push(['DIFF', path, a ? 'staging sends it, the fake server does not' : 'the fake server sends it, staging does not'])
      continue
    }
    const types = (node) => new Set([...node.kinds].filter((kind) => kind !== 'null'))
    const [ta, tb] = [types(a), types(b)]
    if (ta.size && tb.size && list(ta) !== list(tb)) found.push(['DIFF', path, `type: staging ${list(ta)}, fake ${list(tb)}`])
    if (a.kinds.has('null') !== b.kinds.has('null')) found.push(['note', path, `null only on ${a.kinds.has('null') ? 'staging' : 'the fake server'}`])
    const dates = (node) => new Set([...node.formats].filter((format) => format.startsWith('date')))
    const [da, db] = [dates(a), dates(b)]
    if (da.size && db.size && list(da) !== list(db)) found.push(['DIFF', path, `date format: staging ${list(da)}, fake ${list(db)}`])
    else if (a.formats.size && b.formats.size && ![...a.formats].some((format) => b.formats.has(format))) found.push(['note', path, `string form: staging ${list(a.formats)}, fake ${list(b.formats)}`])
    const unknown = [...a.values].filter((value) => !b.values.has(value))
    if (unknown.length && b.values.size) found.push(['note', path, `values staging has and the fake data does not: ${unknown.sort().join('|')}`])
    const extra = [...b.values].filter((value) => !a.values.has(value))
    if (extra.length && a.values.size) found.push(['note', path, `values only in the fake data: ${extra.sort().join('|')}`])
    const parent = realShape.get(parentOf(path))
    const fakeParent = fakeShape.get(parentOf(path))
    if (path && !path.endsWith('[]') && parent && fakeParent && a.count < parent.count && b.count === fakeParent.count) found.push(['note', path, 'staging leaves it out on some rows'])
  }
  return found
}

assert.deepEqual(compare({ a: 1, b: '2026-01-01', c: null }, { a: '1', b: '2026-01-01T00:00:00Z', d: 1 }).filter(([level]) => level === 'DIFF').map(([, path]) => path), ['.a', '.b', '.c', '.d'])

const accountsFile = process.env.PUSH_STAGING_ACCOUNTS
if (!accountsFile) throw new Error('set PUSH_STAGING_ACCOUNTS to the accounts file of the staging test person and company')
const accounts = JSON.parse(readFileSync(accountsFile, 'utf8'))

const storage = new Map()
globalThis.localStorage ??= { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) }
const vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), mode: 'test', appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })

const login = async ({ email, password }) => {
  const response = await fetch(`${REAL}/auth/email/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  if (!response.ok) throw new Error(`staging sign-in failed: ${response.status}`)
  return (await response.json()).data
}

const member = accounts.members.find((item) => item.role === 'ADMIN') ?? accounts.members[0]
const [person, company] = await Promise.all([login(accounts.person), login(member)])

/** One fake server per account kind: the persona and the signed-in user are module state. */
const fakeServer = async (persona) => {
  vite.moduleGraph.invalidateAll()
  const mock = await vite.ssrLoadModule('/packages/testing/mock/index.ts')
  const { sessionStore } = await vite.ssrLoadModule('/packages/core/session/session.ts')
  return async (path, init) => {
    mock.setMockPersona(persona)
    sessionStore.save(mock.mockSession(persona))
    return mock.mockFetch(`${FAKE}/${path}`, init)
  }
}
const fakes = { person: await fakeServer('personal'), company: await fakeServer('employer-pro') }
fakes.guest = fakes.person

let running = 0
const waiting = []
const limited = async (task) => {
  while (running >= PARALLEL) await new Promise((resolve) => waiting.push(resolve))
  running += 1
  try {
    return await task()
  } finally {
    running -= 1
    waiting.shift()?.()
  }
}

const answerOf = async (response) => {
  const type = response.headers.get('content-type')?.split(';')[0] ?? ''
  if (type !== 'application/json') {
    await response.body?.cancel()
    return { status: response.status, body: { contentType: type } }
  }
  return { status: response.status, body: await response.json() }
}

const real = { person, company }
const cache = new Map()
const read = (side, who, path) => {
  const key = `${side} ${who} ${path}`
  if (!cache.has(key)) {
    cache.set(key, limited(async () => answerOf(side === 'real'
      ? await fetch(`${REAL}/${path}`, { headers: real[who] ? { authorization: `Bearer ${real[who].accessToken}` } : {}, signal: AbortSignal.timeout(20_000) })
      : await fakes[who](path, { headers: who !== 'guest' ? { authorization: 'Bearer fake' } : {} }))))
  }
  return cache.get(key)
}

/** Ids come from each side's own lists. null when the list has nothing to pick. */
const pick = async (side, who, path, get = (row) => row.id, want = () => true) => {
  const { body } = await read(side, who, path)
  const row = (Array.isArray(body?.data) ? body.data : []).find(want)
  return row ? encodeURIComponent(get(row)) : null
}
const withId = (from, then, get, want) => async (side, who) => {
  const id = await pick(side, who, from, get, want)
  return id && then(id)
}

const month = new Date().toISOString().slice(0, 7)
const range = `from=${month}-01T00:00:00.000Z&to=${month}-28T00:00:00.000Z`
const OFFERS = 'me/offers?box=received'
const mine = 'companies/me/postings'
const applicant = (then) => async (side, who) => {
  const posting = await pick(side, who, mine, undefined, (row) => row.applicantCount > 0)
  const id = posting && await pick(side, who, `postings/${posting}/applicants`, (row) => row.applicationId)
  return id && then(`postings/${posting}/applicants/${id}`, side, who)
}

const PUBLIC = [
  'legal',
  'postings?limit=5',
  'postings?sort=popular&limit=5',
  'postings/locations',
  withId('postings?limit=5', (id) => `postings/${id}`),
  'posts?limit=5',
  withId('posts?limit=5', (id) => `posts/${id}`),
  withId('posts?limit=20', (id) => `posts/${id}/comments`, undefined, (row) => row.commentCount > 0),
  'profiles',
  withId('profiles', (id) => `profiles/${id}`, (row) => row.userId),
  'search?q=a&type=postings',
  'search?q=a&type=posts',
  'search?q=a&type=people',
]
const PERSON = [
  ...PUBLIC,
  'auth/me', 'me/contact', 'me/profile', 'me/settings', 'me/consents', 'me/notice', 'billing', 'integrations/google',
  'me/bookmarks', 'me/follows', 'me/posts', 'me/commented-posts', 'me/blocks', 'me/links',
  'me/notifications', 'me/notifications/unread',
  OFFERS, 'me/offers?box=sent',
  withId(OFFERS, (id) => `me/offers/${id}`),
  withId(OFFERS, (id) => `me/offers/${id}/messages`, undefined, (row) => row.status === 'ACCEPTED'),
  'applications',
  withId('applications', (id) => `applications/${id}`),
  withId('applications', (id) => `applications/${id}/sent`, undefined, (row) => row.appliedAt),
  'documents',
  withId('documents', (id) => `documents/${id}`),
  'sources?limit=100', 'sources?kind=UPLOAD&limit=100', 'sources?kind=AI&limit=100',
  withId('sources?kind=UPLOAD&limit=100', (id) => `sources/${id}/content`),
  `calendar/events?${range}&limit=100`,
  'conversations?audience=PERSONAL',
  withId('conversations?audience=PERSONAL', (id) => `conversations/${id}/messages`),
  withId('conversations?audience=PERSONAL', (id) => `conversations/${id}/turns`),
  withId('conversations?audience=PERSONAL', (id) => `conversations/${id}/messages/stream/active`),
]
const COMPANY = [
  'auth/me', 'me/settings', 'me/consents', 'me/notice', 'me/notifications', 'me/notifications/unread',
  'companies/me', 'companies/me/members', 'companies/me/invites', mine,
  withId(mine, (id) => `postings/${id}`),
  withId(mine, (id) => `postings/${id}/applicants`, undefined, (row) => row.applicantCount > 0),
  withId(mine, (id) => `postings/${id}/applicant-counts`),
  applicant((path) => path),
  applicant(async (path, side, who) => {
    const { body } = await read(side, who, path)
    const file = body?.data?.files?.[0]
    return file && `${path}/files/${encodeURIComponent(file.id)}`
  }),
  'billing', 'billing/ledger', 'me/offers?box=sent',
  withId('me/offers?box=sent', (id) => `me/offers/${id}`),
  'conversations?audience=EMPLOYER',
  withId('conversations?audience=EMPLOYER', (id) => `conversations/${id}/messages`),
  withId('conversations?audience=EMPLOYER', (id) => `conversations/${id}/turns`),
  `calendar/events?${range}&limit=100`,
]
// Well-formed uuid that nobody has.
const NOBODY = '00000000-0000-4000-8000-000000000000'
const JUNK = { zz: 1 }
const own = {
  document: withId('documents', (id) => id),
  conversation: withId('conversations?audience=PERSONAL', (id) => id),
  employerConversation: withId('conversations?audience=EMPLOYER', (id) => id),
  application: withId('applications', (id) => id),
  posting: withId(mine, (id) => id),
}

// [who, method, path, body]. `:id` becomes an unknown id. A path without `:id` needs a body the server must refuse.
const PUBLIC_WRITES = [
  ['POST', 'auth/email/login', { email: 'nobody@example.invalid', password: 'wrong-password-1' }],
  ['POST', 'auth/email/signup', { email: 'not-an-email' }],
  ['POST', 'auth/email/signup/code', { email: 'not-an-email', code: '000000' }],
  ['POST', 'auth/email/signup/business', { token: 'bad', bNo: '0000000000', startDt: '20200101', pNm: 'x', bNm: 'x' }],
  ['POST', 'auth/email/verify', { token: 'bad', password: 'wrong-password-1' }],
  ['POST', 'auth/email/password-reset', { email: 'not-an-email' }],
  ['POST', 'auth/email/password-reset/confirm', { token: 'bad', password: 'wrong-password-1' }],
  ['POST', 'auth/exchange', { code: 'bad', codeVerifier: 'x' }],
  ['POST', 'auth/refresh', { refreshToken: 'bad' }],
]
// push-be ignores unknown fields on these and stores the row again.
const IGNORES_UNKNOWN = new Set(['me/settings', 'me/profile'])
const WRITES = [
  ['person', 'PATCH', 'me/settings', { locale: 'zz' }],
  ['person', 'PATCH', 'me/profile', { jobCategory: 'zz' }],
  ['person', 'PUT', 'me/consents', { referenceData: 'zz' }],
  ['person', 'PUT', 'me/consents/terms', { marketing: 'zz' }],
  ['person', 'POST', 'me/links', { url: '' }],
  ['person', 'DELETE', 'me/links/:id'],
  ['person', 'POST', 'me/links/:id/restore'],
  ['person', 'POST', 'me/blocks', { userId: NOBODY }],
  ['person', 'DELETE', 'me/blocks/:id'],
  ['person', 'POST', 'me/notifications/read', { ids: 'zz' }],
  ['person', 'POST', 'me/content-reports', { targetType: 'zz', targetId: NOBODY }],
  ['person', 'POST', 'me/contact/email/send', { email: 'not-an-email' }],
  ['person', 'POST', 'me/contact/email', { email: 'not-an-email', code: '000000' }],
  ['person', 'POST', 'users/:id/follow'],
  ['person', 'DELETE', 'users/:id/follow'],
  ['person', 'POST', 'posts', { category: 'zz', title: '', body: '', imageKeys: [] }],
  ['person', 'PATCH', 'posts/:id', { title: 'x', body: 'x' }],
  ['person', 'DELETE', 'posts/:id'],
  ['person', 'POST', 'posts/:id/comments', { body: 'x' }],
  ['person', 'PATCH', 'posts/:id/comments/:id', { body: 'x' }],
  ['person', 'DELETE', 'posts/:id/comments/:id'],
  ['person', 'POST', 'postings/:id/bookmark'],
  ['person', 'DELETE', 'postings/:id/bookmark'],
  ['person', 'POST', 'me/offers/:id/accept', {}],
  ['person', 'POST', 'me/offers/:id/decline'],
  ['person', 'POST', 'me/offers/:id/archive'],
  ['person', 'POST', 'me/offers/:id/unarchive'],
  ['person', 'POST', 'me/offers/:id/report', {}],
  ['person', 'POST', 'me/offers/:id/messages', { body: 'x' }],
  ['person', 'PATCH', 'applications/:id', { expectedRevision: 1, stage: 'WITHDRAWN' }],
  ['person', 'PATCH', 'documents/:id', { expectedRevision: 1, title: 'x' }],
  ['person', 'POST', 'documents/:id/archive', { expectedRevision: 1 }],
  ['person', 'POST', 'documents/:id/restore', { expectedRevision: 1 }],
  ['person', 'POST', 'sources', new FormData()],
  ['person', 'DELETE', 'sources/:id'],
  ['person', 'POST', 'uploads/images', new FormData()],
  ['person', 'POST', 'calendar/events', { type: 'CUSTOM', title: '', startsAt: 'x' }],
  ['person', 'PATCH', 'calendar/events/:id', { expectedRevision: 1, title: 'x' }],
  ['person', 'DELETE', 'calendar/events/:id', { expectedRevision: 1 }],
  ['company', 'POST', 'conversations', { title: 1, audience: 'EMPLOYER' }],
  ['person', 'PATCH', 'conversations/:id', { expectedRevision: 1, title: 'x' }],
  ['person', 'DELETE', 'conversations/:id'],
  ['person', 'POST', 'conversations/:id/attachments', {}],
  ['person', 'POST', 'conversations/:id/messages/stream', { text: '', accessMode: 'zz' }],
  ['person', 'POST', 'conversations/:id/stream/cancel'],
  ['person', 'POST', 'conversations/:id/approvals/:id', { optionId: 'x' }],
  ['company', 'PATCH', 'companies/me', { name: 1 }],
  ['company', 'POST', 'companies/verify', { bNo: 1 }],
  ['company', 'POST', 'companies/me/invites', { email: 'not-an-email' }],
  ['company', 'POST', 'companies/me/invites/:id/resend'],
  ['company', 'DELETE', 'companies/me/invites/:id'],
  ['company', 'POST', 'companies/invites/bad-token/accept'],
  ['company', 'DELETE', 'companies/me/members/:id'],
  ['company', 'PATCH', 'companies/me/members/:id', { role: 'ADMIN' }],
  ['company', 'POST', 'postings', { title: 1 }],
  ['company', 'PATCH', 'postings/:id', { expectedRevision: 1, title: 'x' }],
  ['company', 'POST', 'postings/:id/close', { expectedRevision: 1 }],
  ['company', 'PATCH', 'postings/:id/applicants/:id', { stage: 'REJECTED', expectedRevision: 1 }],
  ['company', 'POST', 'profiles/:id/offer', { message: 'x' }],
]

/** A write on each side: what it answered. A 2xx on staging means the table is wrong. */
const send = async (side, who, method, path, body, key = randomUUID()) => {
  const form = body instanceof FormData
  const headers = { ...(body === undefined || form ? {} : { 'content-type': 'application/json' }), ...(method === 'POST' ? { 'idempotency-key': key } : {}) }
  if (who !== 'guest') headers.authorization = side === 'real' ? `Bearer ${real[who].accessToken}` : 'Bearer fake'
  const init = { method, headers, ...(body === undefined ? {} : { body: form ? body : JSON.stringify(body) }) }
  return limited(async () => answerOf(side === 'real' ? await fetch(`${REAL}/${path}`, { ...init, signal: AbortSignal.timeout(20_000) }) : await fakes[who](path, init)))
}
const verdict = ({ status, body }) => `${status}${body?.error?.code ? ` ${body.error.code}` : ''}`

const refusals = []
const ANSWERS_204 = new Set(['DELETE me/blocks/:id'])
const refuse = async (kind, who, method, path, body) => {
  const paths = await Promise.all(['real', 'fake'].map((side) => (typeof path === 'string' ? path : path(side, who))))
  const name = `${method} ${label(paths[0] || paths[1] || 'unknown')}`
  if (!paths[0] || !paths[1]) return skipped.push(`${who} ${name} ${kind}: nothing to open`)
  const [a, b] = await Promise.all(['real', 'fake'].map((side, i) => send(side, who, method, paths[i], body)))
  refusals.push({ kind, who, name, real: verdict(a), fake: verdict(b), written: a.status < 300 && !ANSWERS_204.has(name) })
}

const refused = () => {
  const cases = []
  for (const [method, path, body] of PUBLIC_WRITES) {
    cases.push(refuse('wrong value', 'guest', method, path, body), refuse('wrong field', 'guest', method, path, JUNK))
  }
  for (const [who, method, path, body] of WRITES) {
    const unknown = path.replaceAll(':id', NOBODY)
    const other = who === 'person' ? 'company' : 'person'
    cases.push(refuse('signed out', 'guest', method, unknown, body))
    cases.push(refuse(path.includes(':id') || path.includes('bad-token') ? 'unknown id' : 'wrong value', who, method, unknown, body))
    if (body !== undefined && !(body instanceof FormData) && !IGNORES_UNKNOWN.has(path)) cases.push(refuse('wrong field', who, method, unknown, JUNK))
    if (who === 'company' ? path !== 'conversations' : /^(applications|documents|sources|me\/offers|me\/content)/.test(path)) cases.push(refuse('other account type', other, method, unknown, body))
  }
  // Applying: only to a posting that does not exist.
  const apply = `postings/${NOBODY}/apply`
  cases.push(refuse('signed out', 'guest', 'POST', apply, JUNK), refuse('wrong field', 'person', 'POST', apply, JUNK), refuse('other account type', 'company', 'POST', apply, JUNK))
  // Old version of an object the account owns: 409, so nothing changes.
  const mineOf = (find, who, then) => async (side) => {
    const id = await find(side, who)
    return id && then(id)
  }
  const old = 999999
  cases.push(
    refuse('old version', 'person', 'PATCH', mineOf(own.document, 'person', (id) => `documents/${id}`), { expectedRevision: old, title: 'x' }),
    refuse('old version', 'person', 'POST', mineOf(own.document, 'person', (id) => `documents/${id}/archive`), { expectedRevision: old }),
    refuse('old version', 'person', 'PATCH', mineOf(own.conversation, 'person', (id) => `conversations/${id}`), { expectedRevision: old, title: 'x' }),
    refuse('old version', 'person', 'PATCH', mineOf(own.application, 'person', (id) => `applications/${id}`), { expectedRevision: old, stage: 'WITHDRAWN' }),
    refuse('old version', 'person', 'PATCH', 'me/profile', { expectedUpdatedAt: '2000-01-01T00:00:00Z', headline: 'x' }),
    refuse('old version', 'company', 'PATCH', mineOf(own.posting, 'company', (id) => `postings/${id}`), { expectedRevision: old, title: 'x' }),
    refuse('old version', 'company', 'POST', mineOf(own.posting, 'company', (id) => `postings/${id}/close`), { expectedRevision: old }),
    refuse('old version', 'company', 'PATCH', applicant((path) => path), { stage: 'REJECTED', expectedRevision: old }),
    // The other account's own object.
    refuse('foreign id', 'company', 'PATCH', mineOf(own.document, 'person', (id) => `documents/${id}`), { expectedRevision: 1, title: 'x' }),
    refuse('foreign id', 'company', 'DELETE', mineOf(own.conversation, 'person', (id) => `conversations/${id}`)),
    refuse('foreign id', 'person', 'PATCH', mineOf(own.posting, 'company', (id) => `postings/${id}`), { expectedRevision: 1, title: 'x' }),
  )
  return Promise.all(cases)
}

/** The same key twice on a write that works, made with a calendar event that is removed again. */
const secondPress = async () => {
  const walk = async (side) => {
    const key = randomUUID()
    const event = { type: 'CUSTOM', title: 'compare-fake', startsAt: `${month}-15T03:00:00.000Z`, endsAt: `${month}-15T04:00:00.000Z` }
    const first = await send(side, 'person', 'POST', 'calendar/events', event, key)
    const again = await send(side, 'person', 'POST', 'calendar/events', event, key)
    const changed = await send(side, 'person', 'POST', 'calendar/events', { ...event, title: 'compare-fake 2' }, key)
    const made = first.body?.data
    if (made) {
      const removed = await send(side, 'person', 'DELETE', `calendar/events/${made.id}`, { expectedRevision: made.revision })
      if (removed.status >= 300) throw new Error(`${side}: the calendar event of the second press check was not removed (${verdict(removed)})`)
    }
    return [verdict(first), `${verdict(again)} ${again.body?.data?.id === made?.id ? 'same object' : 'another object'}`, verdict(changed)]
  }
  const [a, b] = await Promise.all([walk('real'), walk('fake')])
  ;['first press', 'same key, same body', 'same key, another body'].forEach((kind, i) => refusals.push({ kind, who: 'person', name: 'POST calendar/events', real: a[i], fake: b[i] }))
}

/** What the two staging accounts hold, to prove that no refused write changed it. */
const holdings = async () => {
  const paths = { person: ['me/profile', 'me/settings', 'me/consents', 'me/links', 'me/blocks', 'me/bookmarks', 'me/follows', 'me/posts', 'documents', 'applications', 'conversations?audience=PERSONAL', `calendar/events?${range}&limit=100`], company: ['companies/me', 'companies/me/members', 'companies/me/invites', mine, 'conversations?audience=EMPLOYER'] }
  const rows = Object.entries(paths).flatMap(([who, list]) => list.map((path) => [who, path]))
  return Promise.all(rows.map(async ([who, path]) => [`${who} ${path}`, JSON.stringify((await (await fetch(`${REAL}/${path}`, { headers: { authorization: `Bearer ${real[who].accessToken}` } })).json()).data)]))
}

const PAGED = {
  person: ['postings', 'posts', 'me/bookmarks', 'me/posts', 'me/notifications', OFFERS, 'applications', 'documents', 'me/links', 'me/follows'],
  company: [mine, 'billing/ledger', 'me/notifications'],
}

const label = (path) => path.replace(/(?<=\/)(?!applicant-counts|commented-posts|content-reports|password-reset)[\w~%]*[\d-][\w~%-]*(?=\/|\?|$)/g, ':id').replace(range, 'from&to')
const results = []
const skipped = []

const check = async (who, entry) => {
  const [realPath, fakePath] = await Promise.all(['real', 'fake'].map((side) => (typeof entry === 'string' ? entry : entry(side, who))))
  const name = label(realPath || fakePath || String(entry))
  if (!realPath || !fakePath) return skipped.push(`${who} ${realPath || fakePath ? name : 'a detail read'}: nothing to open on ${realPath ? 'the fake server' : 'staging'}`)
  const [a, b] = await Promise.all([read('real', who, realPath), read('fake', who, fakePath)])
  if (a.status !== b.status) return results.push([who, name, 'DIFF', '', `status: staging ${a.status} ${a.body?.error?.code ?? ''}, fake ${b.status} ${b.body?.error?.code ?? ''}`])
  for (const [level, path, text] of compare(a.body, b.body)) results.push([who, name, level, path, text])
}

/** limit=1: a second page exists exactly when hasMore says so, and it holds another row. */
const paging = async (who, path) => {
  const join = path.includes('?') ? '&' : '?'
  const walk = async (side) => {
    const first = (await read(side, who, `${path}${join}limit=1`)).body
    if (!first?.page?.hasMore) return first?.page ? `${first.data.length > 1 ? 'ignores limit' : 'one page'}` : 'no page object'
    const next = (await read(side, who, `${path}${join}limit=1&cursor=${encodeURIComponent(first.page.nextCursor)}`)).body
    if (first.data.length !== 1) return 'ignores limit'
    return next?.data?.[0] && JSON.stringify(next.data[0]) !== JSON.stringify(first.data[0]) ? 'pages' : 'cursor does not advance'
  }
  const [a, b] = await Promise.all([walk('real'), walk('fake')])
  if (a !== b) results.push([who, label(path), a === 'one page' || b === 'one page' ? 'note' : 'DIFF', '', `paging: staging "${a}", fake "${b}"`])
}

const started = Date.now()
try {
  await Promise.all([
    ...PERSON.map((entry) => check('person', entry)),
    ...COMPANY.map((entry) => check('company', entry)),
    ...PUBLIC.map((entry) => check('guest', entry)),
    ...Object.entries(PAGED).flatMap(([who, paths]) => paths.map((path) => paging(who, path))),
  ])
  const before = await holdings()
  await refused()
  await secondPress()
  const after = new Map(await holdings())
  for (const [name, value] of before) if (after.get(name) !== value) results.push([name, '', 'DIFF', '', 'staging holds something else than before the writes'])
} finally {
  await Promise.all([person, company].map((session) => fetch(`${REAL}/auth/logout`, { method: 'POST', headers: { authorization: `Bearer ${session.accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: session.refreshToken }) })))
  await vite.close()
}

const lines = results
  .filter(([, , level]) => level === 'DIFF' || process.argv.includes('--all'))
  .map(([who, name, level, path, text]) => `${level} ${who} ${name} ${path} — ${text}`)
  .sort()
console.log([...new Set(lines)].join('\n'))
if (process.argv.includes('--all')) console.log(skipped.sort().map((line) => `skip ${line}`).join('\n'))
const wrong = refusals.filter((item) => item.real !== item.fake || item.written)
const rows = (process.argv.includes('--all') ? refusals : wrong).map((item) => `${item.real !== item.fake ? 'DIFF' : item.written ? 'WRITTEN' : 'same'} ${item.who} ${item.name} [${item.kind}] — staging ${item.real}, fake ${item.fake}`)
console.log(rows.sort().join('\n'))
const differences = results.filter(([, , level]) => level === 'DIFF').length + wrong.length
console.log(`${cache.size} reads, ${refusals.length} writes, ${differences} differences, ${skipped.length} not compared, ${Math.round((Date.now() - started) / 1000)} s`)
process.exitCode = differences ? 1 : 0
