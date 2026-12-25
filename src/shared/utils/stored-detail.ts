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

export const storedLoad = <T,>(key: unknown[], load: () => Promise<T>) => async () => {
  const data = await load()
  write(JSON.stringify(key), data)
  return data
}
