import type { CalendarEvent } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createPortal } from 'react-dom'

import { calendarDelete } from '../api/hooks'
import ConfirmDialog from '../../../shared/ui/confirm-dialog'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import { CALENDAR_COPY } from '../constants'
import { staleEntry } from '../utils/calendar-failure'

type Props = { entry: CalendarEvent; onClose: () => void; onRemoved: () => void; onStale: (message: string) => void }

const CalendarRemoveDialog = ({ entry, onClose, onRemoved, onStale }: Props) => {
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => calendarDelete(entry.id, entry.revision),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['calendar'] })
      onRemoved()
    },
    onError: async (error) => {
      const stale = staleEntry(error)
      if (!stale) return
      await queryClient.invalidateQueries({ queryKey: ['calendar'] })
      onStale(stale)
    },
  })
  const removeOnce = useSingleFlight<void>(remove.mutate)
  return createPortal(
    <ConfirmDialog
      title={CALENDAR_COPY.removeTitle}
      body={
        <>
          {CALENDAR_COPY.removeBody}
          {remove.isError ? (
            <p className="auth-error" role="alert">
              {CALENDAR_COPY.removeFailed}
            </p>
          ) : null}
        </>
      }
      confirmLabel={CALENDAR_COPY.remove}
      danger
      busy={remove.isPending}
      lockWhileBusy
      onConfirm={() => removeOnce()}
      onClose={onClose}
    />,
    document.querySelector('.browser') ?? document.body,
  )
}

export default CalendarRemoveDialog
