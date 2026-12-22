import Dialog from '../../../shared/ui/dialog'
import { AI_NOTICE_TITLE } from '../constants'
import AiNotice from './ai-notice'

const AiNoticeDialog = ({
  pending,
  failed,
  onConfirm,
  onClose,
}: {
  pending: boolean
  failed: boolean
  onConfirm: () => void
  onClose: () => void
}) => (
  <Dialog label={AI_NOTICE_TITLE} onClose={onClose} className="ai-notice-dialog">
    <AiNotice pending={pending} failed={failed} onConfirm={onConfirm} />
  </Dialog>
)

export default AiNoticeDialog
