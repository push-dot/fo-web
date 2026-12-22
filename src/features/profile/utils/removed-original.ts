import type { OriginalRemovedReason } from '@push/api-client'
import { displayName } from '../../../shared/utils/format'

export type RemovedOriginal = {
  id: string
  fileName: string
  originalRemovedReason?: OriginalRemovedReason | null
}

export const isOriginalRemoved = (item: Pick<RemovedOriginal, 'originalRemovedReason'>) =>
  item.originalRemovedReason === 'RESIDENT_NUMBER'

export const removedName = (fileName: string) => displayName(fileName)

export const isRepeatRemoved = (
  item: RemovedOriginal,
  all: RemovedOriginal[],
  memory?: ReadonlyMap<string, string>,
) => {
  if (!isOriginalRemoved(item)) return false
  const name = removedName(item.fileName)
  if (all.some((other) => other.id !== item.id && isOriginalRemoved(other) && removedName(other.fileName) === name)) {
    return true
  }
  if (memory) {
    for (const [id, remembered] of memory) {
      if (id !== item.id && remembered === name) return true
    }
  }
  return false
}

export const rememberRemovedOriginals = (memory: Map<string, string>, items: RemovedOriginal[]) => {
  for (const item of items) {
    if (isOriginalRemoved(item)) memory.set(item.id, removedName(item.fileName))
  }
}
