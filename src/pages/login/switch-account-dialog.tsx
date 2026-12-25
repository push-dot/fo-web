import { useQueryClient, type QueryClient } from '@tanstack/react-query'

import { useAuthMe } from '../../features/auth'
import { sessionStore } from '../../shared/auth/session'
import ConfirmDialog from '../../shared/ui/confirm-dialog'
import { SWITCH_BODY, SWITCH_CONFIRM, SWITCH_KEEP, SWITCH_NOW, SWITCH_OTHER, SWITCH_TITLE } from './constants'

const SwitchAccountDialog = ({ onContinue, onKeep }: { onContinue: (queryClient: QueryClient) => void; onKeep: () => void }) => {
  const queryClient = useQueryClient()
  const me = useAuthMe(true)
  return (
    <ConfirmDialog
      title={SWITCH_TITLE}
      body={
        <>
          {SWITCH_NOW}
          <b>{me.data?.email || sessionStore.load()?.user.displayName || SWITCH_OTHER}</b>
          {SWITCH_BODY}
        </>
      }
      confirmLabel={SWITCH_CONFIRM}
      cancelLabel={SWITCH_KEEP}
      onConfirm={() => onContinue(queryClient)}
      onClose={onKeep}
    />
  )
}

export default SwitchAccountDialog
