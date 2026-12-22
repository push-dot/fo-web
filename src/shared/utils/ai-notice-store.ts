import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

const emit = () => {
  for (const listener of listeners) listener()
}

export const requestAiNotice = () => {
  if (open) return
  open = true
  emit()
}

export const closeAiNotice = () => {
  if (!open) return
  open = false
  emit()
}

export const useAiNoticeOpen = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => open,
    () => false,
  )
