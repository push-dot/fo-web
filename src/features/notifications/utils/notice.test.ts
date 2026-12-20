import { describe, expect, it } from 'vitest'

import { readDismissedNotice, saveDismissedNotice, visibleNotice } from './notice'

const notice = { key: 'terms-1.1', title: '약관과 개인정보 처리방침이 2027년 1월 5일에 바뀌어요', body: '', url: 'https://push.example/terms', effectiveOn: '2027-01-05' }

const memory = () => {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value), removeItem: (key: string) => void items.delete(key) }
}

describe('notice banner state', () => {
  it('shows the notice until that notice is closed, and a newer notice again', () => {
    expect(visibleNotice(notice, null)).toBe(notice)
    expect(visibleNotice(notice, 'terms-1.1')).toBeNull()
    expect(visibleNotice(notice, 'terms-1.0')).toBe(notice)
    expect(visibleNotice(null, null)).toBeNull()
  })

  it('remembers the closed notice key, and reads nothing when storage throws', () => {
    const storage = memory()
    expect(readDismissedNotice(storage)).toBeNull()
    saveDismissedNotice('terms-1.1', storage)
    expect(readDismissedNotice(storage)).toBe('terms-1.1')
    const broken = { ...storage, getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(readDismissedNotice(broken)).toBeNull()
    expect(() => saveDismissedNotice('terms-1.1', broken)).not.toThrow()
  })
})
