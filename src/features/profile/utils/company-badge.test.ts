import { describe, expect, it } from 'vitest'

import { companyBadge } from './company-badge'

describe('companyBadge', () => {
  it('labels a verified company', () => {
    expect(companyBadge({ verifiedCompany: { name: '누리클라우드' } })).toBe('누리클라우드 재직 인증')
  })

  it('hides the badge without a verified company', () => {
    expect(companyBadge({ verifiedCompany: null })).toBeNull()
    expect(companyBadge({})).toBeNull()
  })
})
