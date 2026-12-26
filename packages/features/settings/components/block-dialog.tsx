import type { UserRef } from '@push/api-client'
import { createPortal } from 'react-dom'

import { useBlockPerson } from '../api/hooks'
import ConfirmDialog from '@web/ui/confirm-dialog'
import { BLOCK_COPY } from '../constants'

type Props = { person: Pick<UserRef, 'id' | 'displayName'>; onClose: () => void; onDone: (message: string, failed: boolean) => void }

const BlockDialog = ({ person, onClose, onDone }: Props) => {
  const block = useBlockPerson(person.id, (gone) => onDone(gone ? BLOCK_COPY.gone : BLOCK_COPY.done, gone))
  return createPortal(
    <ConfirmDialog
      title={BLOCK_COPY.title(person.displayName)}
      body={
        <>
          {BLOCK_COPY.body}
          {block.failed ? (
            <p className="auth-error" role="alert">
              {block.unknown ? BLOCK_COPY.unknown : BLOCK_COPY.failed}
            </p>
          ) : null}
        </>
      }
      confirmLabel={BLOCK_COPY.action}
      danger
      busy={block.pending}
      lockWhileBusy
      onConfirm={() => block.send()}
      onClose={onClose}
    />,
    document.querySelector('.browser') ?? document.body,
  )
}

export default BlockDialog
