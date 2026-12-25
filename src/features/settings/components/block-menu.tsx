import type { UserRef } from '@push/api-client'
import { useState } from 'react'

import { REPORT_COPY, ReportDialog, type ReportTarget } from '../../report'
import Icon from '../../../shared/ui/icon'
import Menu from '../../../shared/ui/menu'
import Popover from '../../../shared/ui/popover'
import Toast, { useToast } from '../../../shared/ui/toast'
import { useUnblockPerson } from '../api/hooks'
import { BLOCK_COPY, BLOCK_OFFERED, BLOCKED_COPY } from '../constants'
import BlockDialog from './block-dialog'

type Props = { person: Pick<UserRef, 'id' | 'displayName'>; label?: string; blocked?: boolean; report?: ReportTarget }

const BlockMenu = ({ person, label = BLOCK_COPY.menu, blocked = false, report }: Props) => {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const [reporting, setReporting] = useState(false)
  const { message, tone, show } = useToast()
  const unblock = useUnblockPerson(person.id, (failed) => show(failed ? BLOCKED_COPY.failed : BLOCK_COPY.unblocked, failed ? { tone: 'err' } : undefined))
  if (!BLOCK_OFFERED && !blocked) return <Toast message={message} tone={tone} />
  const reportable = BLOCK_OFFERED && report
  const items = [
    ...(reportable ? [{ label: REPORT_COPY.action, onSelect: () => setReporting(true) }] : []),
    blocked ? { label: BLOCKED_COPY.unblock, onSelect: () => unblock() } : { label: BLOCK_COPY.action, danger: true, onSelect: () => setAsking(true) },
  ]
  return (
    <div className="post-more">
      <button type="button" className="hbtn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="more" size={20} width={2.4} />
      </button>
      {open ? (
        <Popover label={label} className="post-pop" onClose={() => setOpen(false)}>
          <Menu items={items} onClose={() => setOpen(false)} />
        </Popover>
      ) : null}
      {asking ? (
        <BlockDialog
          person={person}
          onClose={() => setAsking(false)}
          onDone={(text, failed) => {
            setAsking(false)
            show(text, failed ? { tone: 'err' } : undefined)
          }}
        />
      ) : null}
      {reporting && report ? <ReportDialog {...report} onClose={() => setReporting(false)} block={blocked ? undefined : { label: BLOCK_COPY.action, onSelect: () => setAsking(true) }} /> : null}
      <Toast message={message} tone={tone} />
    </div>
  )
}

export default BlockMenu
