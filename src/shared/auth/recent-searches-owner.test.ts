// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'

import { RECENT_SEARCH_KEY } from './constants'
import { createSessionStore, type StorageLike } from './session'

const memory = (): StorageLike => {
  const items = new Map<string, string>()
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value), removeItem: (key) => void items.delete(key) }
}

const of = (id: string) => ({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id, displayName: id, locale: 'ko', accountType: 'PERSONAL' as const, companyId: null, companyRole: null } })

const kept = () => localStorage.getItem(RECENT_SEARCH_KEY)

describe('recent searches and the account', () => {
  const storage = memory()
  const store = createSessionStore(storage)

  beforeEach(() => {
    store.clear()
    store.save(of('u1'))
    localStorage.setItem(RECENT_SEARCH_KEY, '["서버"]')
  })

  it('go at sign-out', () => {
    store.clear()
    expect(kept()).toBeNull()
  })

  it('go when another account signs in', () => {
    store.save(of('u2'))
    expect(kept()).toBeNull()
  })

  it('stay when a sign-in runs out and the same account comes back, also after a reload', () => {
    store.expire()
    expect(kept()).not.toBeNull()
    createSessionStore(memory()).save(of('u1'))
    expect(kept()).not.toBeNull()
  })

  it('go when another account signs in after a sign-in ran out', () => {
    store.expire()
    createSessionStore(memory()).save(of('u2'))
    expect(kept()).toBeNull()
  })

  it('go for another account when the sign-in was lost without a word, as with a cookie', () => {
    localStorage.setItem('push-recent-searches-owner', 'u1')
    createSessionStore(memory()).save(of('u2'))
    expect(kept()).toBeNull()
  })

  it('remember whose they are for someone signed in before this rule', () => {
    localStorage.removeItem('push-recent-searches-owner')
    store.expire()
    store.save(of('u2'))
    expect(kept()).toBeNull()
  })

  it('stay for the account that signs in after searching as a guest', () => {
    store.clear()
    localStorage.setItem(RECENT_SEARCH_KEY, '["디자인"]')
    store.save(of('u3'))
    expect(kept()).not.toBeNull()
  })
})
