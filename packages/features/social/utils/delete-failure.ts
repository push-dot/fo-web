import { ApiError } from '@push/api-client'

import { unanswered } from '@web/core/utils/server-reason'
import { DELETE_COPY, DELETE_UNKNOWN, type DeleteKind } from '../constants'

export const deleteFailure = (kind: DeleteKind, error: unknown) =>
  unanswered(error) ? DELETE_UNKNOWN : error instanceof ApiError && error.status === 403 ? DELETE_COPY[kind].forbidden : DELETE_COPY[kind].failed
