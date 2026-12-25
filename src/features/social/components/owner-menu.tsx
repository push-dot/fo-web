import { useState } from 'react'

import { DELETE_ACTION, type DeleteKind, DELETE_COPY, EDIT_COPY, EDIT_OFFERED } from '../constants'
import Icon from '../../../shared/ui/icon'
import Menu from '../../../shared/ui/menu'
import Popover from '../../../shared/ui/popover'
import DeleteDialog from './delete-dialog'

type OwnerMenuProps = { kind: DeleteKind; label?: string; onDelete: () => Promise<unknown>; onDeleted: () => void; onEdit?: () => void }

const OwnerMenu = ({ kind, label = DELETE_COPY[kind].menu, onDelete, onDeleted, onEdit }: OwnerMenuProps) => {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  return (
    <div className="post-more">
      <button type="button" className="hbtn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="more" size={20} width={2.4} />
      </button>
      {open ? (
        <Popover label={label} className="post-pop" onClose={() => setOpen(false)}>
          <Menu items={[...(EDIT_OFFERED && onEdit ? [{ label: EDIT_COPY.action, icon: 'pencil' as const, onSelect: onEdit }] : []), { label: DELETE_ACTION, icon: 'trash', danger: true, onSelect: () => setAsking(true) }]} onClose={() => setOpen(false)} />
        </Popover>
      ) : null}
      {asking ? <DeleteDialog kind={kind} onDelete={onDelete} onDeleted={onDeleted} onClose={() => setAsking(false)} /> : null}
    </div>
  )
}

export default OwnerMenu
