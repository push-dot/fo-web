import { readFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { createApi, type Client } from '@push/api-client'
import { describe, expect, it } from 'vitest'
import { ROOT } from './boundaries.js'
import { productFiles } from './product-files'

// A POST the client gives a new key on every press. It may be called only when a second one does no harm.
const NO_KEY_NEEDED: Record<string, string> = {
  'auth.exchange': 'the server takes the code once',
  'auth.emailLogin': 'another sign-in makes nothing a person sees',
  'auth.emailSignup': 'the server refuses a second mail inside its wait',
  'auth.emailSignupBusiness': 'only checks the business number',
  'auth.emailSignupPhoneSend': 'the server refuses a second text inside its wait',
  'auth.phoneSend': 'the server refuses a second text inside its wait',
  'auth.requestPasswordReset': 'signed out, so the server keeps no key; it limits the mails to one address',
  'auth.logout': 'signing out twice is signing out',
  'postings.apply': 'the server answers with the application it already has',
  'postings.bookmark': 'the server keeps one bookmark',
  'postings.close': 'the server checks the revision',
  'documents.archive': 'the server checks the revision',
  'documents.restore': 'the server checks the revision',
  'profiles.follow': 'the server keeps one follow',
  'me.sendContactEmail': 'the server refuses a second mail inside its wait',
  'me.archiveOffer': 'archived stays archived',
  'me.unarchiveOffer': 'unarchived stays unarchived',
  'me.blockUser': 'the server keeps one block',
  'me.restoreLink': 'restored stays restored',
  'me.readNotifications': 'read stays read',
  'uploads.image': 'shows nowhere until a save that has its own key',
  'conversations.cancel': 'stopping twice is stopping',
  'conversations.resolveApproval': 'the server makes the key from the card',
}

// Payment and plan calls are not judged here.
const PAYMENT = ['billing.checkout', 'billing.topup', 'billing.portal', 'billing.tossBillingAuth', 'billing.tossBillingConfirm', 'billing.tossTopup', 'billing.tossTopupConfirm', 'billing.tossCancel', 'billing.verifyIap']

const postEndpoints = async () => {
  let posted = false
  const answer = async () => ({ data: {} })
  const client = {
    get: answer,
    patch: answer,
    put: answer,
    delete: answer,
    post: () => {
      posted = true
      return answer()
    },
    raw: (method: string) => {
      posted = method === 'POST'
      return answer()
    },
  } as unknown as Client
  const found: string[] = []
  for (const [group, members] of Object.entries(createApi(client))) {
    if (typeof members !== 'object') continue
    for (const [name, call] of Object.entries(members as Record<string, (...args: string[]) => unknown>)) {
      posted = false
      const result = call('x', 'x', 'x') as { next?: () => Promise<unknown> }
      // A stream posts when it is first read, and then fails on the empty answer.
      await Promise.resolve(result.next ? result.next() : result).catch(() => undefined)
      if (posted) found.push(`${group}.${name}`)
    }
  }
  return found
}

const sources = productFiles()
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.|node_modules/.test(file) && !relative(ROOT, file).startsWith(`packages${sep}testing`))
  .map((file) => ({ path: relative(ROOT, file).split(sep).join('/'), text: readFileSync(file, 'utf8') }))

describe('a POST that makes something carries the same key on a second press', () => {
  it('calls a POST of the API client only when a repeat does no harm', async () => {
    const posts = new Set(await postEndpoints())
    const called = new Set(sources.flatMap(({ text }) => [...text.matchAll(/\bapi\.(\w+)\.(\w+)/g)].map(([, group, name]) => `${group}.${name}`)).filter((name) => posts.has(name)))
    const unkeyed = [...called].filter((name) => !NO_KEY_NEEDED[name] && !PAYMENT.includes(name))
    expect(unkeyed, 'use sameKeyData, sameKeyPost or sameKeyForm, or say here why a repeat is safe').toEqual([])
    expect(Object.keys(NO_KEY_NEEDED).filter((name) => !called.has(name))).toEqual([])
  })

  it('posts by hand only from the same-key helper', () => {
    const byHand = sources.filter(({ text }) => /\bhttp\.(post\b|raw\(\s*'POST')/.test(text)).map(({ path }) => path)
    expect(byHand).toEqual(['packages/core/api/operations.ts', 'packages/core/api/same-key.ts'])
    expect(sources.find(({ path }) => path === 'packages/core/api/operations.ts')!.text.match(/\bhttp\.(post\b|raw\(\s*'POST')/g)).toHaveLength(1)
  })
})
