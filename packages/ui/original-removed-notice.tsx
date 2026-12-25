import { LEGAL_OPERATOR } from '@push/shared/contact'
import {
  ORIGINAL_REMOVED_AGAIN_PREFIX,
  ORIGINAL_REMOVED_AGAIN_SUFFIX,
  ORIGINAL_REMOVED_NOTICE,
} from '@web/core/config/documents'

const OriginalRemovedNotice = ({ again = false, className }: { again?: boolean; className?: string }) => (
  <span className={className}>
    {ORIGINAL_REMOVED_NOTICE}
    {again ? (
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
