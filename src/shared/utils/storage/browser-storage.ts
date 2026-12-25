export type KeyValueStore = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

const reach = (get: () => Storage): Storage | null => {
  try {
    return get() ?? null
  } catch {
    return null
  }
}

export const browserLocalStorage = (): KeyValueStore | null => reach(() => localStorage)

export const browserSessionStorage = (): KeyValueStore | null => reach(() => sessionStorage)

export const removeSessionKeys = (matches: (key: string) => boolean) => {
  const storage = reach(() => sessionStorage)
  if (!storage) return
  Object.keys(storage).filter(matches).forEach((key) => storage.removeItem(key))
}
