import { describe, expect, it } from 'vitest'

import source from './offer-composer.tsx?raw'

describe('the offer reply', () => {
  it('stops where the server does', () => {
    expect(source).toContain('maxLength={2000}')
  })
})
