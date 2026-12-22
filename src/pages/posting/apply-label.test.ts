import { describe, expect, it } from 'vitest'
import { guestApplyAction, postingActionMode } from '../../features/postings'

describe('guest apply', () => {
  it('opens the login dialog for a guest and the sheet for a person', () => {
    expect(postingActionMode({ webView: false, accountType: null })).toBe('guest')
    expect(guestApplyAction('guest', false)).toBe('dialog')
    expect(guestApplyAction('personal', false)).toBe('sheet')
    expect(guestApplyAction('personal', true)).toBe('done')
    expect(guestApplyAction('employer', false)).toBe('ignore')
  })

  it('never starts an application for a sample posting, including after returning from login', () => {
    expect(guestApplyAction('guest', false, true)).toBe('ignore')
    expect(guestApplyAction('personal', false, true)).toBe('ignore')
    expect(guestApplyAction('personal', true, true)).toBe('done')
  })

  it('never starts an application after a withdrawal', () => {
    expect(guestApplyAction('personal', true, false, true)).toBe('done')
    expect(guestApplyAction('personal', false, false, true)).toBe('ignore')
    expect(guestApplyAction('guest', false, false, true)).toBe('ignore')
  })
})
