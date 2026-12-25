import { lazy, Suspense, useMemo, useState } from 'react'
import { useAiNoticeOpen } from '@web/core/utils/ai-notice-store'
import AiConsentFailed from './ai-consent/failed'

const AiConsentHost = () => {
  const open = useAiNoticeOpen()
  const [attempt, setAttempt] = useState(0)
  const AiConsentDialog = useMemo(
    () =>
      lazy(() =>
        import('@web/features/chat')
          .then((module) => ({ default: module.AiConsentDialog }))
          .catch(() => ({
            default: () => <AiConsentFailed again={attempt > 0} onRetry={() => setAttempt((count) => count + 1)} />,
          })),
      ),
    [attempt],
  )
  if (!open) return null
  return (
    <Suspense fallback={null}>
      <AiConsentDialog />
    </Suspense>
  )
}

export default AiConsentHost
