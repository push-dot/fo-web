import { LEGAL_OPERATOR } from '@push/shared/contact'
import {
  ORIGINAL_REMOVED_AGAIN_PREFIX,
  ORIGINAL_REMOVED_AGAIN_SUFFIX,
} from '@web/core/config/documents'
import { maskedNotice } from '@web/core/utils/masking'

type Props = { again?: boolean; kinds?: string[]; reason?: string; className?: string }

const OriginalRemovedNotice = ({ again = false, kinds, reason, className }: Props) => (
  <span className={className}>
    {maskedNotice(kinds)}
    {reason ? ` ${reason}` : null}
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
