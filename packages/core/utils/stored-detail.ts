import { sessionStore } from '../session/session'

const STORE_PREFIX = 'push:detail:'

export const readStored = <T extends object>(key: string): T | undefined => {
  try {
    const raw = localStorage.getItem(STORE_PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}

const write = (key: string, data: unknown) => {
  try {
    localStorage.setItem(STORE_PREFIX + key, JSON.stringify(data))
  } catch {
  }
}

export const forgetStored = () => {
  try {
    Object.keys(localStorage).filter((key) => key.startsWith(STORE_PREFIX)).forEach((key) => localStorage.removeItem(key))
  } catch {
  }
}

export const storedLoad = <T,>(key: unknown[], load: () => Promise<T>) => async () => {
  const owner = sessionStore.load()?.user?.id
  const data = await load()
  if (sessionStore.load()?.user?.id === owner) write(JSON.stringify(key), data)
  return data
}
