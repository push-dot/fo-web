import type { Session } from '@push/api-client'

import { authLogout } from '@web/core/api/operations'
import { reportOnce } from '@web/core/monitoring'
import { cookieSession } from '@web/core/session/cookie-session'
import { sessionStore } from '@web/core/session/session'

export const replaceSession = async (next: Session) => {
  const old = sessionStore.load()?.refreshToken
  if (!cookieSession && old) await authLogout(old).catch((error) => reportOnce('old session not signed out', error))
  sessionStore.save(next)
}
