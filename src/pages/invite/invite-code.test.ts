import { describe, expect, it } from 'vitest'
import { appInviteUrl, inviteLinkCode, invitePath, inviteUrl } from './invite-code'
import { claimStoreJump, storeJumpKey } from './storage'

describe('invite code', () => {
  it('accepts 8 letters or digits in any case and uppercases links', () => {
    expect(inviteLinkCode('abcd1234')).toBe('ABCD1234')
    expect(invitePath('abcd1234')).toBe('/invite/ABCD1234')
    expect(appInviteUrl('abcd1234')).toBe('pushbot://invite/ABCD1234')
    expect(inviteUrl('https://push.devcyjoon.tech', 'abcd1234')).toBe(
      'https://push.devcyjoon.tech/invite/ABCD1234',
    )
  })

  it('escapes a malformed value and caps it at 64 characters', () => {
    const long = `<script>${'a'.repeat(80)}`
    const encoded = inviteLinkCode(long)

    expect(encoded).not.toContain('<')
    expect(encoded).not.toContain('>')
    expect(encoded.length).toBeLessThanOrEqual(64 * 3)
    expect(invitePath(long)).toBe(`/invite/${encoded}`)
    expect(appInviteUrl('bad code')).toBe('pushbot://invite/bad%20code')
    expect(inviteLinkCode('a/b')).toBe('a%2Fb')
  })

  it('only jumps once per code and tab', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    } as unknown as Storage

    expect(storeJumpKey('abcd1234')).toBe('push:invite:store-jump:ABCD1234')
    expect(claimStoreJump(storage, 'abcd1234')).toBe(true)
    expect(claimStoreJump(storage, 'abcd1234')).toBe(false)
    expect(claimStoreJump(storage, 'other123')).toBe(true)
  })

  it('does not jump when storage is missing or throws', () => {
    expect(claimStoreJump(undefined, 'abcd1234')).toBe(false)
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
    } as unknown as Storage
    expect(claimStoreJump(broken, 'abcd1234')).toBe(false)
  })
})
