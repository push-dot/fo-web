import { describe, expect, it } from 'vitest'
import { sanitizeReturnTo } from '../../../shared/auth/return-to'
import { outsideAddress } from '../utils/outside-address'

const ORIGIN = 'https://push.devcyjoon.tech'

describe('outsideAddress', () => {
  it('carries the wanted page from the sign-in pages', () => {
    const address = new URL(outsideAddress(`${ORIGIN}/login`, '/postings/1', 'PERSONAL'))
    expect(address.searchParams.get('next')).toBe('/postings/1')
  })

  it('keeps the company tab', () => {
    expect(outsideAddress(`${ORIGIN}/signup`, '/', 'EMPLOYER')).toBe(`${ORIGIN}/signup?accountType=EMPLOYER`)
  })

  it('opens every other page as it is', () => {
    expect(outsideAddress(`${ORIGIN}/invites/abc`, '/postings/1', 'EMPLOYER')).toBe(`${ORIGIN}/invites/abc`)
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example'])('refuses %s as the wanted page', (value) => {
    expect(sanitizeReturnTo(value)).toBe('/')
  })
})
