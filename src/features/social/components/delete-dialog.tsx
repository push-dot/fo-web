import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { DELETE_ACTION, type DeleteKind, DELETE_COPY } from '../constants'
import { deleteFailure } from '../utils/delete-failure'
import ConfirmDialog from '@web/ui/confirm-dialog'
import { useSingleFlight } from '@web/core/utils/use-single-flight'

type DeleteDialogProps = { kind: DeleteKind; onDelete: () => Promise<unknown>; onDeleted: () => void; onClose: () => void }

const DeleteDialog = ({ kind, onDelete, onDeleted, onClose }: DeleteDialogProps) => {
  const remove = useMutation({
    mutationFn: onDelete,
    onSuccess: () => {
      done.after = onDeleted
      onClose()
    },
  })
  const [done] = useState<{ after?: () => void }>(() => ({}))
  useEffect(() => () => done.after?.(), [done])
  const removeOnce = useSingleFlight(remove.mutate)
  const copy = DELETE_COPY[kind]
  return createPortal(
    <ConfirmDialog
      title={copy.title}
      body={
        <>
          {copy.body}
          {remove.isError ? (
            <p className="auth-error" role="alert">
              {deleteFailure(kind, remove.error)}
            </p>
          ) : null}
        </>
      }
      confirmLabel={DELETE_ACTION}
      danger
      busy={remove.isPending}
      lockWhileBusy
      onConfirm={() => removeOnce(undefined)}
      onClose={onClose}
    />,
    document.querySelector('.browser') ?? document.body,
  )
}

export default DeleteDialog
