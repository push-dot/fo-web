import Dialog from '../../../shared/ui/dialog'
import {
  CHANGE_TERMS,
  CHANGE_TITLE,
  DOWNGRADE_SEATS,
  PLAN_CANCEL,
  SUBSCRIBE_CONFIRM,
  SUBSCRIBE_START,
  SUBSCRIBE_TITLE,
} from '../constants'
import DialogHead from './dialog-head'

const SubscribeDialog = ({
  name,
  price,
  change,
  downgrade,
  terms,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  name: string
  price: string
  change: boolean
  downgrade: boolean
  terms: readonly string[]
  pending: boolean
  error: string | null
  onConfirm: () => void
  onClose: () => void
}) => {
  const title = change ? CHANGE_TITLE : SUBSCRIBE_TITLE
  return (
    <Dialog label={title} onClose={onClose} className="plan-dialog">
      <DialogHead title={title} subtitle={`${name} · ${price}`} onClose={onClose} />
      <ul className="c1 t2 plan-dialog-terms">
        {(change ? CHANGE_TERMS : [SUBSCRIBE_START]).map((term) => (
          <li key={term}>{term}</li>
        ))}
        {downgrade ? <li>{DOWNGRADE_SEATS}</li> : null}
        {terms.map((term) => (
          <li key={term}>{term}</li>
        ))}
      </ul>
      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="sheet-actions">
        <button type="button" className="btn sec" onClick={onClose}>
          {PLAN_CANCEL}
        </button>
        <button type="button" className="btn pri" disabled={pending} onClick={onConfirm}>
          {SUBSCRIBE_CONFIRM}
        </button>
      </div>
    </Dialog>
  )
}

export default SubscribeDialog