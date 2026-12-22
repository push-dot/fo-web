import { lazy, Suspense } from 'react'
import { useSession } from '../shared/auth/use-session'
import { useAiNoticeOpen } from '../shared/utils/ai-notice-store'

const AiConsentDialog = lazy(() =>
  import('../features/chat').then((module) => ({ default: module.AiConsentDialog })),
)

const PersonalAiNotice = lazy(() => import('./personal-ai-notice'))

const AiConsentHost = () => {
  const open = useAiNoticeOpen()
  const session = useSession()
  if (!open) return null
  if (session?.user.accountType !== 'EMPLOYER') {
    return (
      <Suspense fallback={null}>
        <PersonalAiNotice />
      </Suspense>
    )
  }
  return (
    <Suspense fallback={null}>
      <AiConsentDialog />
    </Suspense>
  )
}

export default AiConsentHost