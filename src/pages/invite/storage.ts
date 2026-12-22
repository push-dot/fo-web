import { STORE_JUMP_KEY } from './constants'
import { inviteLinkCode } from './invite-code'

export const storeJumpKey = (raw: string) => `${STORE_JUMP_KEY}${inviteLinkCode(raw)}`

export const claimStoreJump = (storage: Storage | undefined, raw: string): boolean => {
  if (!storage) return false
  try {
    const key = storeJumpKey(raw)
    if (storage.getItem(key) !== null) return false
    storage.setItem(key, '1')
    return true
  } catch {
    return false
  }
}

export const claimTabStoreJump = (raw: string): boolean => {
  try {
    return claimStoreJump(window.sessionStorage, raw)
  } catch {
    return false
  }
}
