import type { ReactNode } from 'react'
import Dialog from './dialog'

type ConfirmProps = {
  title: string
  body?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  danger?: boolean
  busy?: boolean
  busyLabel?: string
  busyStatus?: ReactNode
  lockWhileBusy?: boolean
  even?: boolean
  onConfirm: () => void
  onClose: () => void
}

const ignore = () => undefined

const ConfirmDialog = ({
  title,
  body,
  confirmLabel,
  cancelLabel = '취소',
  danger = false,
  busy = false,
  busyLabel,
  busyStatus,
  lockWhileBusy = false,
  even = false,
  onConfirm,
  onClose,
}: ConfirmProps) => {
  const locked = busy && lockWhileBusy
  return (
    <Dialog label={title} onClose={locked ? ignore : onClose} lockFocus={locked} className="confirm">
      <div className="confirm-copy">
        <h2 className="h3">{title}</h2>
        {body ? <div className="b2 t3">{body}</div> : null}
        {busy && busyStatus !== undefined ? (
          <div className="b2 t3" role="status">
            {busyStatus}
          </div>
        ) : null}
      </div>
      <div className={even ? 'sheet-actions even' : 'sheet-actions'}>
        <button type="button" className="btn sec" disabled={locked} onClick={onClose}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={even ? 'btn sec' : danger ? 'btn danger' : 'btn pri'}
          disabled={busy}
          aria-busy={busy && busyLabel ? true : undefined}
          onClick={onConfirm}
        >
          {busy && busyLabel ? (
            <>
              <span className="auth-spin" aria-hidden="true" />
              {busyLabel}
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </Dialog>
  )
}

export default ConfirmDialog
