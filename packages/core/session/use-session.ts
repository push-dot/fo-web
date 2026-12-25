import type { Session } from '@push/api-client'
import { useEffect, useState } from 'react'
import { sessionStore } from './session'

export const useSession = () => {
  const [session, setSession] = useState<Session | null>(() => sessionStore.load())
  useEffect(() => {
    const read = () => setSession(sessionStore.load())
    const stop = sessionStore.subscribe(read)
    if (sessionStore.token() !== (session?.accessToken ?? null)) read()
    return stop
  }, [])
  return session
}
