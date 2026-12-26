import { afterEach, describe, expect, it, vi } from 'vitest'

import { saveReturnTo, takeReturnTo } from './return-path'

describe('return path', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is taken once and never leads to an outside address', () => {
    const items = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    })
    saveReturnTo('/invites/tok')
    expect(takeReturnTo()).toBe('/invites/tok')
    expect(takeReturnTo()).toBe('/')
    saveReturnTo('https://evil.example')
    expect(takeReturnTo()).toBe('/')
  })
})
