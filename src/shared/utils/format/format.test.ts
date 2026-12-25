import { describe, expect, it } from 'vitest'
import { dDay, isDeadlinePassed, initials, lengthCount, periodLabel, roleLabel } from './format'

describe('format', () => {
  const today = new Date('2026-10-20T23:30:00+09:00')
  it('dDay', () => {
    expect(dDay('2026-11-02', today)).toBe('D-13')
    expect(dDay('2026-10-20', today)).toBe('D-day')
    expect(dDay('2026-10-19', today)).toBe('마감')
    expect(dDay(null, today)).toBeNull()
  })
  it('a deadline passes at Korean midnight', () => {
    expect(isDeadlinePassed('2026-10-20', new Date('2026-10-20T23:59:59.999+09:00'))).toBe(false)
    expect(isDeadlinePassed('2026-10-20', new Date('2026-10-21T00:00:00+09:00'))).toBe(true)
    expect(isDeadlinePassed(null)).toBe(false)
  })
  it('periodLabel / roleLabel / initials', () => {
    expect(periodLabel({ startedOn: '2023-03-01', endedOn: null })).toBe('2023년 3월 – 현재')
    expect(periodLabel({ startedOn: '2021-07-01', endedOn: '2023-02-28' })).toBe('2021년 7월 – 2023년 2월')
    expect(roleLabel('dev', 4)).toBe('개발 · 4년차')
    expect(roleLabel(null, 4)).toBe('4년차')
    expect(roleLabel('ops', null)).toBe('경영지원')
    expect(initials('이하은')).toBe('하은')
    expect(initials('민지')).toBe('민지')
  })
  it('lengthCount writes every text counter the same way', () => {
    expect(lengthCount(86, 2000)).toBe('86 / 2,000')
    expect(lengthCount(96, 500)).toBe('96 / 500')
  })
})
