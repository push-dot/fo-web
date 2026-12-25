import { useSyncExternalStore } from 'react'
import type { AccountType } from '@push/api-client'

let asking: AccountType | null = null
const listeners = new Set<() => void>()

const set = (next: AccountType | null) => {
  asking = next
  for (const listener of listeners) listener()
}

export const askToOpenOutside = (accountType: AccountType) => set(accountType)

export const closeOutsideNotice = () => set(null)

export const useOutsideNotice = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => asking,
    () => null,
  )
