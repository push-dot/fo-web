import type { CurrentNotice } from '@push/api-client'

import { browserLocalStorage, type KeyValueStore } from '../../../shared/utils/storage'
import { NOTICE_DISMISSED_KEY } from '../constants'

export const visibleNotice = (notice: CurrentNotice | null | undefined, dismissed: string | null) =>
  notice && notice.key !== dismissed ? notice : null

export const readDismissedNotice = (storage: KeyValueStore | null = browserLocalStorage()) => {
  try {
    return storage?.getItem(NOTICE_DISMISSED_KEY) ?? null
  } catch {
    return null
  }
}

export const saveDismissedNotice = (key: string, storage: KeyValueStore | null = browserLocalStorage()) => {
  try {
    storage?.setItem(NOTICE_DISMISSED_KEY, key)
  } catch {
    return
  }
}
