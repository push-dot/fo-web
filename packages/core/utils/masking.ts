import { ApiError } from '@push/api-client'

import {
  HELD_NOTICE,
  heldKindNotice,
  HOLDS_FILES_NOTICE,
  MASKED_KIND_NAMES,
  MASKED_NOTICE,
  maskedKindNotice,
  TEXT_ONLY_NOTICE,
  UNREADABLE_NOTICE,
  UNREADABLE_REASONS,
  UPLOAD_REFUSALS,
} from '@web/core/config/masking'
import { displayName } from '@web/core/utils/format'

type Checked = { fileName?: string; reason?: unknown; maskedKinds?: unknown; originalRemovedReason?: string | null }

const NUMBER_REASONS: readonly string[] = ['RESIDENT_NUMBER', 'SENSITIVE_NUMBER']

const kindList = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : [])

const onlyName = (kinds: string[]) => (kinds.length === 1 ? MASKED_KIND_NAMES[kinds[0] ?? ''] : undefined)

export const maskedKindsOf = (item: object) => kindList((item as Checked).maskedKinds)

export const isOriginalRemoved = (item: object) => Boolean((item as Checked).originalRemovedReason)

export const isMasked = (item: object) => isOriginalRemoved(item) || maskedKindsOf(item).length > 0

export const removedWithoutNumber = (item: object) => {
  const reason = (item as Checked).originalRemovedReason
  return maskedKindsOf(item).length === 0 && reason && !NUMBER_REASONS.includes(reason) ? reason : null
}

export const maskedNotice = (item: object) => {
  const other = removedWithoutNumber(item)
  if (other) return other === 'HOLDS_FILES' ? HOLDS_FILES_NOTICE : TEXT_ONLY_NOTICE
  const kinds = maskedKindsOf(item)
  const name = onlyName(kinds)
  return name ? maskedKindNotice(name) : MASKED_NOTICE
}

export const attachedNotice = (answer: object) => {
  if (!isMasked(answer)) return null
  const { fileName } = answer as Checked
  const notice = maskedNotice(answer)
  return fileName ? `${displayName(fileName)} · ${notice}` : notice
}

export const uploadRefusal = (error: unknown) => {
  if (!(error instanceof ApiError)) return null
  if (error.code === 'UNREADABLE_SOURCE') {
    return UNREADABLE_REASONS[String((error.details as Checked | undefined)?.reason)] ?? UNREADABLE_NOTICE
  }
  if (error.code !== 'PICTURE_HOLDS_NUMBER') return UPLOAD_REFUSALS[error.code] ?? null
  const name = onlyName(kindList((error.details as Checked | undefined)?.maskedKinds))
  return name ? heldKindNotice(name) : HELD_NOTICE
}
