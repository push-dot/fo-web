import { useState } from 'react'

import { useWithdrawApplication } from '../api/hooks'
import ConfirmDialog from '../../../shared/ui/confirm-dialog'
import { focusHeading } from '../../../shared/ui/focus'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import { BLOCKED_APPLICATION_STAGES, WITHDRAW_COPY } from '../constants'
import type { OwnApplication } from '../types'

type Props = { application: OwnApplication; onDone: (text: string) => void; onFailed: (text: string) => void }

const WithdrawApplication = ({ application, onDone, onFailed }: Props) => {
  const [asking, setAsking] = useState(false)
  const withdraw = useWithdrawApplication(application.id, application.postingId, (outcome) => {
    setAsking(false)
    if (outcome !== 'done') return onFailed(WITHDRAW_COPY[outcome])
    focusHeading()
    onDone(WITHDRAW_COPY.done)
  })
  const send = useSingleFlight<number>(withdraw.mutate)
  if (application.sentToCompany === false || (BLOCKED_APPLICATION_STAGES as readonly string[]).includes(application.stage)) return null
  return (
    <>
      <button type="button" className="btn sec application-withdraw" onClick={() => setAsking(true)}>
        {WITHDRAW_COPY.button}
      </button>
      {asking ? (
        <ConfirmDialog
          title={WITHDRAW_COPY.title}
          body={WITHDRAW_COPY.body}
          cancelLabel={WITHDRAW_COPY.keep}
          confirmLabel={WITHDRAW_COPY.button}
          danger
          busy={withdraw.isPending}
          lockWhileBusy
          onConfirm={() => send(application.revision)}
          onClose={() => setAsking(false)}
        />
      ) : null}
    </>
  )
}

export default WithdrawApplication
