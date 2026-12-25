import { JOB_CATEGORIES, type Career, type JobCategory } from '@push/api-client'

import { DATE_ONLY, dateLabel, daysApart, koreaDay } from './date-label'

export const isDeadlinePassed = (deadline: string | null | undefined, now = new Date()) => {
  if (!deadline) return false
  return DATE_ONLY.test(deadline) ? deadline < koreaDay(now) : Date.parse(deadline) < now.getTime()
}

export const dDay = (deadline: string | null, today = new Date()): string | null => {
  if (!deadline) return null
  const diff = daysApart(today, deadline)
  return diff < 0 ? '마감' : diff === 0 ? 'D-day' : `D-${diff}`
}

const ym = (iso: string) => `${Number(iso.slice(0, 4))}년 ${Number(iso.slice(5, 7))}월`

export const periodLabel = (c: Pick<Career, 'startedOn' | 'endedOn'>) =>
  `${ym(c.startedOn)} – ${c.endedOn ? ym(c.endedOn) : '현재'}`

export const roleLabel = (category: JobCategory | null, years: number | null) =>
  [category && (JOB_CATEGORIES.find((c) => c.key === category)?.label ?? category), years == null ? null : `${years}년차`]
    .filter(Boolean)
    .join(' · ')

export const initials = (name: string) => ([...name].length >= 3 ? [...name].slice(-2).join('') : name)

export const relativeTime = (iso: string, now = Date.now()) => {
  const delta = now - new Date(iso).getTime()
  const minute = Math.floor(delta / 60000)
  if (minute < 1) return '방금'
  if (minute < 60) return `${minute}분 전`
  const hour = Math.floor(minute / 60)
  if (hour < 24) return `${hour}시간 전`
  const day = daysApart(iso, now)
  if (day === 1) return '어제'
  return day < 7 ? `${day}일 전` : dateLabel(iso)
}

export const compactCount = (count: number) => {
  if (count < 1000) return String(count)
  const value = count / 1000
  const text = value >= 10 ? String(Math.round(value)) : String(Math.round(value * 10) / 10)
  return `${text}천`
}

export const lengthCount = (length: number, max: number) => `${length.toLocaleString('ko-KR')} / ${max.toLocaleString('ko-KR')}`

export const clockLabel = (iso: string) => new Date(iso).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
