import type { Session } from '@push/api-client'

import { authLogout } from '../../shared/api/operations'
import { cookieSession } from '../../shared/auth/cookie-session'
import { sessionStore } from '../../shared/auth/session'

export const replaceSession = async (next: Session) => {
  const old = sessionStore.load()?.refreshToken
  if (!cookieSession && old) await authLogout(old).catch(() => undefined)
  sessionStore.save(next)
}
