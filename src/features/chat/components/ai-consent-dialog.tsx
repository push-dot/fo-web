import { closeAiNotice } from '../../../shared/utils/ai-notice-store'
import { useAiNotice } from '../api/hooks'
import AiNoticeDialog from './ai-notice-dialog'

const AiConsentDialog = () => {
  const { confirm } = useAiNotice()
  return (
    <AiNoticeDialog
      pending={confirm.isPending}
      failed={confirm.isError}
      onClose={closeAiNotice}
      onConfirm={() => confirm.mutate(undefined, { onSuccess: () => closeAiNotice() })}
    />
  )
}

export default AiConsentDialog
