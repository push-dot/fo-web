import { LEGAL_OPERATOR } from '@push/shared/contact'
import {
  ORIGINAL_REMOVED_AGAIN_PREFIX,
  ORIGINAL_REMOVED_AGAIN_SUFFIX,
  HOLDS_FILES_APPLY_REASON,
  ORIGINAL_ONLY_APPLY_REASON,
  ORIGINAL_REMOVED_APPLY_REASON,
} from '@web/core/config/documents'
import { maskedNotice, removedWithoutNumber } from '@web/core/utils/masking'

type Props = { file: object; again?: boolean; applying?: boolean; className?: string }

const applyReason = (other: string | null) => {
  if (!other) return ORIGINAL_REMOVED_APPLY_REASON
  return other === 'HOLDS_FILES' ? HOLDS_FILES_APPLY_REASON : ORIGINAL_ONLY_APPLY_REASON
}

const OriginalRemovedNotice = ({ file, again = false, applying = false, className }: Props) => (
  <span className={className}>
    {maskedNotice(file)}
    {applying ? ` ${applyReason(removedWithoutNumber(file))}` : null}
    {again && !removedWithoutNumber(file) ? (
      <>
        {' '}
        {ORIGINAL_REMOVED_AGAIN_PREFIX}
        <a href={`mailto:${LEGAL_OPERATOR.contactEmail}`}>{LEGAL_OPERATOR.contactEmail}</a>
        {ORIGINAL_REMOVED_AGAIN_SUFFIX}
      </>
    ) : null}
  </span>
)

export default OriginalRemovedNotice
