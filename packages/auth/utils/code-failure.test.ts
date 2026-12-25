import { describe, expect, it } from 'vitest'

import { codeFailure, signupRestart } from './code-failure'

describe('codeFailure', () => {
  it('reads mail and phone code errors the same way', () => {
    expect(codeFailure({ code: 'EMAIL_CODE_INVALID', details: { attemptsLeft: 2 } })).toEqual({ kind: 'wrong' })
    expect(codeFailure({ code: 'PHONE_CODE_INVALID' })).toEqual({ kind: 'wrong' })
    expect(codeFailure({ code: 'EMAIL_CODE_EXPIRED' })).toEqual({ kind: 'expired' })
    expect(codeFailure({ code: 'RATE_LIMITED', details: { reason: 'TOO_MANY_ATTEMPTS', maxAttempts: 5 } })).toEqual({ kind: 'limit', maxAttempts: 5 })
    expect(codeFailure({ code: 'RATE_LIMITED', details: { retryAfterSec: 60 } })).toEqual({ kind: 'failed' })
    expect(codeFailure(new Error('x'))).toEqual({ kind: 'failed' })
  })

  it('sends an expired or unknown signup token back to the start', () => {
    expect(signupRestart({ code: 'TOKEN_EXPIRED' })).toBe(true)
    expect(signupRestart({ code: 'UNAUTHENTICATED' })).toBe(true)
    expect(signupRestart({ code: 'SIGNUP_STEP_REQUIRED' })).toBe(false)
  })
})
