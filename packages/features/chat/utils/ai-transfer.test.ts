import { describe, expect, it } from 'vitest'
import { aiTransferAllowed } from './ai-transfer'

describe('aiTransferAllowed', () => {
  it('is on exactly when aiTransfer.at is set, whatever aiTransferValid says', () => {
    expect(aiTransferAllowed({ aiTransfer: { version: '1.0', at: 'now' } })).toBe(true)
    expect(aiTransferAllowed({ aiTransfer: { version: null, at: null } })).toBe(false)
    expect(aiTransferAllowed({})).toBe(false)
    expect(aiTransferAllowed(undefined)).toBe(false)
  })
})
