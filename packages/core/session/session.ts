import type { Session } from '@push/api-client'
import { mockBuild } from '../utils/bridge'
import { browserLocalStorage, browserSessionStorage, removeSessionKeys } from '../utils/storage'
import { LEAVING_KEY, RECENT_SEARCH_KEY, RECENT_SEARCH_OWNER_KEY, SESSION_EXPIRED_KEY, SESSION_STORAGE_KEY, UNSAVED_PREFIX } from './constants'
import { cookieSession } from './cookie-session'
import { usesMockSessionStorage } from './mock-session-storage'

export type StorageLike = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

const memoryStorage = (): StorageLike => {
  const items = new Map<string, string>()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value)
    },
    removeItem: (key) => {
      items.delete(key)
    },
  }
}

const defaultStorage = (): StorageLike => {
  if (cookieSession) return memoryStorage()
  const local = browserLocalStorage()
  const session = browserSessionStorage()
  if (!local || !session) return memoryStorage()
  return storageForSession(documentUsesMockSession(), { local, session })
}

export const storageForSession = (mock: boolean, available: { local: StorageLike; session: StorageLike }) =>
  mock ? available.session : available.local

export const documentUsesMockSession = (
  build = mockBuild,
  search = typeof window === 'undefined' ? '' : window.location.search,
  injected = typeof window === 'undefined' ? false : !!(window as Window & { __PUSH__?: { mock?: boolean } }).__PUSH__?.mock,
) =>
  usesMockSessionStorage(build, new URLSearchParams(search).has('mock'), injected)

const dropSearches = (next?: string, previous?: string) => {
  const local = browserLocalStorage()
  const owner = local?.getItem(RECENT_SEARCH_OWNER_KEY) ?? previous
  if (next && (!owner || owner === next)) return
  local?.removeItem(RECENT_SEARCH_KEY)
  local?.removeItem(RECENT_SEARCH_OWNER_KEY)
}

let viewers = 0

export const leaving = {
  unsure: () => Boolean(browserSessionStorage()?.getItem(LEAVING_KEY)),
  note: () => browserSessionStorage()?.setItem(LEAVING_KEY, '1'),
  forget: () => browserSessionStorage()?.removeItem(LEAVING_KEY),
  shown: () => {
    viewers += 1
    return () => {
      viewers -= 1
      queueMicrotask(() => {
        if (!viewers) leaving.forget()
      })
    }
  },
}

type SignedIn = Session & { restored?: boolean }

export const createSessionStore = (storage: StorageLike) => {
  const listeners = new Set<() => void>()
  let cameBack = false
  const expired = () => storage.getItem(SESSION_EXPIRED_KEY) !== null
  const forgetUnsaved = () => {
    const owner = load()?.user?.id
    if (!owner && expired()) return
    removeSessionKeys((key) => key.startsWith(UNSAVED_PREFIX) && !(owner && key.startsWith(`${UNSAVED_PREFIX}${owner}:`)))
  }
  const end = () => {
    storage.removeItem(SESSION_STORAGE_KEY)
    emit()
  }
  const emit = () => {
    forgetUnsaved()
    if (load() || !expired()) leaving.forget()
    listeners.forEach((listener) => listener())
  }
  const load = (): Session | null => {
    const raw = storage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as Session | null
      if (!parsed || typeof parsed !== 'object' || !parsed.accessToken) return null
      return parsed
    } catch {
      return null
    }
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === SESSION_STORAGE_KEY || event.key === null) emit()
    })
  }
  return {
    load,
    expired,
    expiredType: () => storage.getItem(SESSION_EXPIRED_KEY),
    cameBack: () => cameBack,
    cameBackSaid: () => {
      cameBack = false
    },
    save: ({ restored, ...session }: SignedIn) => {
      if (restored) cameBack = true
      if (session.user) dropSearches(session.user.id, load()?.user?.id)
      storage.removeItem(SESSION_EXPIRED_KEY)
      storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
      emit()
    },
    clear: () => {
      dropSearches()
      storage.removeItem(SESSION_EXPIRED_KEY)
      end()
    },
    expire: () => {
      const owner = load()?.user?.id
      if (owner) browserLocalStorage()?.setItem(RECENT_SEARCH_OWNER_KEY, owner)
      storage.setItem(SESSION_EXPIRED_KEY, load()?.user?.accountType ?? '1')
      end()
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    token: () => load()?.accessToken ?? null,
  }
}

export const sessionStore = createSessionStore(defaultStorage())

export const readAccessToken = () => sessionStore.token()
