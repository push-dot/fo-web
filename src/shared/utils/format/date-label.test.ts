import { describe, expect, it } from 'vitest'

import { dateLabel } from './date-label'
import { relativeTime } from './format'

const korea = (text: string) => new Date(`${text}+09:00`).toISOString()

describe('a time stamp gives its day in Korea', () => {
  it.each(['00:30', '08:59', '09:00'])('at %s', (clock) => {
    const at = korea(`2026-12-26T${clock}:00`)
    expect(dateLabel(at)).toBe('12월 26일')
  })

  it('keeps a pure date as that day', () => {
    expect(dateLabel('2026-12-26')).toBe('12월 26일')
    expect(dateLabel('soon')).toBe('soon')
  })

  it.each(['00:30', '08:59', '09:00'])('counts days by the Korean calendar at %s', (clock) => {
    const now = Date.parse(korea(`2026-12-26T${clock}:00`))
    const twoDays = korea('2026-12-24T23:30:00')
    expect(relativeTime(twoDays, now)).toBe('2일 전')
  })

  it('says the date after a week', () => {
    const at = korea('2026-12-10T00:30:00')
    const now = Date.parse(korea('2026-12-26T09:00:00'))
    expect(relativeTime(at, now)).toBe('12월 10일')
  })
})
