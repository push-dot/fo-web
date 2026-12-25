import { ApiError, type CalendarEvent, type DataEnvelope } from '@push/api-client'
import { http } from './client'

export type CalendarChange = { expectedRevision: number; title: string; startsAt?: string; endsAt?: string }

export const calendarUpdate = (id: string, change: CalendarChange) =>
  http.patch<DataEnvelope<CalendarEvent>>(`calendar/events/${id}`, { body: change }).then((answer) => answer.data)

export const calendarDelete = (id: string, expectedRevision: number) =>
  http.delete<void>(`calendar/events/${id}`, { body: { expectedRevision } }).catch((error: unknown) => {
    if (!(error instanceof ApiError && error.status === 404)) throw error
  })
