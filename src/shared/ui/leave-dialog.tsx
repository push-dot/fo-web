import type { Blocker } from 'react-router-dom'

import ConfirmDialog from './confirm-dialog'
import { LEAVE_BODY, LEAVE_CONFIRM, LEAVE_STAY, LEAVE_TITLE } from './constants'

const LeaveDialog = ({ blocker }: { blocker: Blocker }) =>
  blocker.state === 'blocked' ? (
    <ConfirmDialog title={LEAVE_TITLE} body={LEAVE_BODY} confirmLabel={LEAVE_CONFIRM} cancelLabel={LEAVE_STAY} danger onConfirm={blocker.proceed} onClose={blocker.reset} />
  ) : null

export default LeaveDialog
