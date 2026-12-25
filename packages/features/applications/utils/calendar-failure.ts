import { ApiError } from '@push/api-client'
import { CALENDAR_COPY } from '../constants'

export const staleEntry = (error: unknown) => {
  if (!(error instanceof ApiError)) return null
  if (error.status === 409) return CALENDAR_COPY.changed
  return error.status === 404 ? CALENDAR_COPY.gone : null
}
