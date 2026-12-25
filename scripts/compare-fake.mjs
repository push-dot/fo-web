// Reads every GET the web uses from staging and from the fake server and compares the shapes, never the values.
// PUSH_STAGING_ACCOUNTS=<json with person and members[] {email,password,role}> node scripts/compare-fake.mjs [--all]
import assert from 'node:assert/strict'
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
  return async (path, signed = true) => {
    mock.setMockPersona(persona)
    sessionStore.save(mock.mockSession(persona))
    return mock.mockFetch(`${FAKE}/${path}`, { headers: signed ? { Authorization: 'Bearer fake' } : {} })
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
      : await fakes[who](path, who !== 'guest'))))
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
const PAGED = {
  person: ['postings', 'posts', 'me/bookmarks', 'me/posts', 'me/notifications', OFFERS, 'applications', 'documents', 'me/links', 'me/follows'],
  company: [mine, 'billing/ledger', 'me/notifications'],
}

const label = (path) => path.replace(/(?<=\/)(?!applicant-counts|commented-posts)[\w~%]*[\d-][\w~%-]*(?=\/|\?|$)/g, ':id').replace(range, 'from&to')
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
const differences = results.filter(([, , level]) => level === 'DIFF').length
console.log(`${cache.size} reads, ${differences} differences, ${skipped.length} not compared, ${Math.round((Date.now() - started) / 1000)} s`)
process.exitCode = differences ? 1 : 0
