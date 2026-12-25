import { describe, expect, it } from 'vitest'

import signup from '../../../../src/pages/login/employer-signup.tsx?raw'
import editor from './posting-editor-page.tsx?raw'

describe('employer inputs stop where the server does', () => {
  it.each([
    ['posting title', editor, 300],
    ['posting location', editor, 80],
    ['signup name', signup, 80],
  ])('%s', (_name, source, max) => {
    expect(source).toContain(`maxLength={${max}}`)
  })
})
