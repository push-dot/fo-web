import { browserSessionStorage } from '../utils/storage'
import { sanitizeReturnTo } from './return-to'
import { RETURN_TO_KEY } from './constants'

export const saveReturnTo = (value: string) => {
  browserSessionStorage()?.setItem(RETURN_TO_KEY, sanitizeReturnTo(value))
}

export const peekReturnTo = () => sanitizeReturnTo(browserSessionStorage()?.getItem(RETURN_TO_KEY) ?? null)

export const takeReturnTo = () => {
  const storage = browserSessionStorage()
  const stored = storage?.getItem(RETURN_TO_KEY) ?? null
  storage?.removeItem(RETURN_TO_KEY)
  return sanitizeReturnTo(stored)
}
