const DAY = 86_400_000
const KOREA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' })

export const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

export const koreaDay = (at: string | number | Date) => (typeof at === 'string' && DATE_ONLY.test(at) ? at : KOREA.format(new Date(at)))

export const daysApart = (from: string | number | Date, to: string | number | Date) => Math.round((Date.parse(koreaDay(to)) - Date.parse(koreaDay(from))) / DAY)

export const dateLabel = (iso: string) => {
  if (Number.isNaN(Date.parse(iso))) return iso
  const [, month, day] = koreaDay(iso).split('-').map(Number)
  return `${month}월 ${day}일`
}
