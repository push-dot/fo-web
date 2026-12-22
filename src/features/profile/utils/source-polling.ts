import { SOURCE_POLL_LIMIT_MS } from '../../../shared/config/documents'

export const sourcePollActive = (
  startedAt: number | null,
  hasUnknown: boolean,
  hidden: boolean,
  now = Date.now(),
) => startedAt !== null && hasUnknown && !hidden && now - startedAt < SOURCE_POLL_LIMIT_MS
