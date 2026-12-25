import { ApiError } from '@push/api-client'

import { DELETE_COPY, type DeleteKind } from '../constants'

export const deleteFailure = (kind: DeleteKind, error: unknown) =>
  error instanceof ApiError && error.status === 403 ? DELETE_COPY[kind].forbidden : DELETE_COPY[kind].failed
