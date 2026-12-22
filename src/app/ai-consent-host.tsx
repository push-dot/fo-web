import { lazy, Suspense } from 'react'
import { useAiNoticeOpen } from '../shared/utils/ai-notice-store'

const AiConsentDialog = lazy(() =>
  import('../features/chat').then((module) => ({ default: module.AiConsentDialog })),
)

const AiConsentHost = () => {
  const open = useAiNoticeOpen()
  if (!open) return null
  return (
    <Suspense fallback={null}>
      <AiConsentDialog />
    </Suspense>
  )
}

export default AiConsentHost
