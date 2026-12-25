import { describe, expect, it } from 'vitest'

import source from './chat-composer.tsx?raw'

describe('the chat message', () => {
  it('stops where the server does', () => {
    expect(source).toContain('maxLength={20_000}')
  })
})
