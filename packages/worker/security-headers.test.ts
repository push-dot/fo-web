import { describe, expect, it } from 'vitest'
import { headersFor } from './security-headers'

describe('headersFor', () => {
  it('reads one path block and skips comments, blank lines and trailing spaces', () => {
    const file = ['# site headers', '/* ', '  # framing', '  X-Frame-Options: DENY', '', '  Content-Security-Policy: default-src \'self\'; img-src https:', '/assets/*', '  Cache-Control: immutable'].join('\r\n')

    expect(headersFor(file, '/*')).toEqual([
      ['X-Frame-Options', 'DENY'],
      ['Content-Security-Policy', "default-src 'self'; img-src https:"],
    ])
  })

  it('returns nothing for a path that is not in the file', () => {
    expect(headersFor('/assets/*\n  Cache-Control: immutable', '/*')).toEqual([])
  })
})
