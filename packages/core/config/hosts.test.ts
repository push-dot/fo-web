import { describe, expect, it } from 'vitest'
import { hostMove } from './hosts'
import { pageOrigin } from './side'

const move = (address: string) => hostMove(new URL(address))
const P = 'https://personal.push.devcyjoon.tech'
const C = 'https://company.push.devcyjoon.tech'
const MAIN = 'https://push.devcyjoon.tech'

describe('which host a path belongs to', () => {
  it('leaves the combined site alone', () => {
    for (const host of [MAIN, 'https://push-fo-web.youngjoon568.workers.dev', 'http://localhost:4174'])
      for (const path of ['/', '/terms', '/employer/postings', '/applications/1', '/login?accountType=EMPLOYER']) expect(move(`${host}${path}`)).toBeNull()
  })

  it('sends company paths to company and what only people use to personal, with the query', () => {
    for (const path of ['/employer', '/employer/postings/1/applicants?tab=a', '/invites/tok', '/login?accountType=EMPLOYER', '/signup?accountType=EMPLOYER&email=a%40b.c', '/me?tab=company'])
      expect(move(`${P}${path}`)).toBe(`${C}${path}`)
    for (const path of ['/applications/1', '/me?tab=documents', '/me?tab=activity&chip=calendar', '/me?tab=profile', '/login?accountType=PERSONAL'])
      expect(move(`${C}${path}`)).toBe(`${P}${path}`)
  })

  it('sends a password reset to company with the token word for word, since only companies have a password', () => {
    const query = '?token=Ab%2Bc%3D_-.9~&x=1'
    expect(move(`${P}/auth/reset${query}`)).toBe(`${C}/auth/reset${query}`)
    expect(move(`${C}/auth/reset${query}`)).toBeNull()
    expect(move(`${MAIN}/auth/reset${query}`)).toBeNull()
  })

  it('keeps shared pages on the host the person is on', () => {
    for (const host of [P, C])
      for (const path of ['/', '/jobs', '/search?q=a', '/postings/1', '/profiles/1', '/hub', '/social', '/posts/1', '/offers', '/offers/1', '/me', '/me?tab=activity&chip=bookmarks', '/settings', '/notifications', '/auth/callback?accountType=EMPLOYER', '/auth/verify', '/login', '/signup'])
        expect(move(`${host}${path}`)).toBeNull()
  })

  it('sends the legal texts, support and invite links to the main site', () => {
    for (const host of [P, C])
      for (const path of ['/terms', '/terms/1.1', '/privacy', '/paid-terms', '/privacy-consent/1.3', '/marketing-consent', '/support', '/invite', '/invite/abc'])
        expect(move(`${host}${path}`)).toBe(`${MAIN}${path}`)
    expect(move('http://personal.localhost:4174/terms')).toBe('http://localhost:4174/terms')
  })

  it('keeps staging on staging between the sides, and takes its legal links to the main site', () => {
    const staging = (side: string) => `https://${side}.staging.push.devcyjoon.tech`
    expect(move(`${staging('personal')}/employer/postings`)).toBe(`${staging('company')}/employer/postings`)
    expect(move(`${staging('company')}/applications/1`)).toBe(`${staging('personal')}/applications/1`)
    for (const path of ['/terms', '/privacy', '/support', '/invite/abc']) expect(move(`${staging('company')}${path}`)).toBe(`${MAIN}${path}`)
  })

  it('never moves a moved address again', () => {
    const paths = ['/', '/jobs', '/search', '/login', '/signup', '/me', '/terms', '/privacy', '/support', '/invite', '/invites/t', '/applications/1', '/offers/1', '/employer', '/employer/chat/new', '/postings/1']
    const queries = ['', '?accountType=PERSONAL', '?accountType=EMPLOYER', '?tab=company', '?tab=documents', '?tab=activity&chip=applications']
    for (const host of [P, C])
      for (const path of paths)
        for (const query of queries) {
          const to = move(`${host}${path}${query}`)
          if (to) expect([to, move(to)]).toEqual([to, null])
        }
  })

  it('names the answering host, and personal for a posting', () => {
    expect(pageOrigin(new URL(`${C}/jobs`), '/jobs')).toBe(C)
    expect(pageOrigin(new URL(`${C}/postings/1`), '/postings/1')).toBe(P)
    expect(pageOrigin(new URL('http://localhost:4174/postings/1'), '/postings/1')).toBe(MAIN)
  })
})
