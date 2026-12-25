import { useState } from 'react'

import Icon from '../../../shared/ui/icon'
import Menu from '../../../shared/ui/menu'
import Popover from '../../../shared/ui/popover'
import { CALENDAR_COPY } from '../constants'

type Props = { title: string; onEdit: () => void; onRemove: () => void }

const CalendarEntryMenu = ({ title, onEdit, onRemove }: Props) => {
  const [open, setOpen] = useState(false)
  const label = `${title.slice(0, 20)} ${CALENDAR_COPY.menu}`
  return (
    <div className="post-more">
      <button type="button" className="hbtn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="more" size={20} width={2.4} />
      </button>
      {open ? (
        <Popover label={label} className="post-pop" onClose={() => setOpen(false)}>
          <Menu
            items={[
              { label: CALENDAR_COPY.edit, icon: 'pencil', onSelect: onEdit },
              { label: CALENDAR_COPY.remove, icon: 'trash', danger: true, onSelect: onRemove },
            ]}
            onClose={() => setOpen(false)}
          />
        </Popover>
      ) : null}
    </div>
  )
}

export default CalendarEntryMenu
