import { ApiError } from '@push/api-client'
import { useSyncExternalStore } from 'react'

import { PICTURE_UPLOADS_OFF_CODE } from '@web/core/config/masking'

let off = false
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const notePictureRefusal = (error: unknown) => {
  if (!(error instanceof ApiError) || error.code !== PICTURE_UPLOADS_OFF_CODE) return
  off = true
  listeners.forEach((listener) => listener())
}

export const usePicturesOff = () => useSyncExternalStore(subscribe, () => off)
