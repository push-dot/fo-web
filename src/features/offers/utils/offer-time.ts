import { dateLabel, daysApart, relativeTime } from '../../../shared/utils/format'

const WEEK_DAYS = 7

export { dateLabel }

export const listTime = (iso: string, now = Date.now()) => {
  const gap = daysApart(iso, now)
  if (gap <= 0) return relativeTime(iso, now)
  if (gap === 1) return '어제'
  return gap < WEEK_DAYS ? `${gap}일 전` : dateLabel(iso)
}

export const dividerLabel = (iso: string, now = Date.now()) => (daysApart(iso, now) === 1 ? '어제' : dateLabel(iso))

export const isNewDay = (iso: string, previous: string | undefined) => !previous || daysApart(previous, iso) !== 0
