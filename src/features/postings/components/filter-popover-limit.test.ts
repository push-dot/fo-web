import { describe, expect, it } from 'vitest'

import source from './filter-popover.tsx?raw'

describe('the skill search', () => {
  it('stops where the server does', () => {
    expect(source).toContain('maxLength={40}')
  })
})
