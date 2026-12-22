import Dialog from '../../../shared/ui/dialog'
import {
  CARD_AGAIN,
  CARD_FIRST,
  CHANGE_DATE_LABEL,
  CHANGE_TERMS,
  CHANGE_TITLE,
  DOWNGRADE_SEATS,
  PAY_NOW_LABEL,
  PLAN_CANCEL,
  START_DATE_LABEL,
  START_TERMS,
  SUBSCRIBE_TITLE,
  payAmount,
} from '../constants'
import DialogHead from './dialog-head'

const SubscribeDialog = ({
  name,
  amount,
  date,
  change,
  downgrade,
  cardRegistered,
  terms,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  name: string
  amount: string
  date: string
  change: boolean
  downgrade: boolean
  cardRegistered: boolean
  terms: readonly string[]
  pending: boolean
  error: string | null
  onConfirm: () => void
  onClose: () => void
}) => {
  const title = change ? CHANGE_TITLE : SUBSCRIBE_TITLE
  return (
    <Dialog label={title} onClose={onClose} className="plan-dialog">
      <DialogHead title={title} subtitle={name} onClose={onClose} />
      <dl className="plan-pay">
        <div>
          <dt>{PAY_NOW_LABEL}</dt>
          <dd>{amount}</dd>
        </div>
        <div>
          <dt>{change ? CHANGE_DATE_LABEL : START_DATE_LABEL}</dt>
          <dd>{date}</dd>
        </div>
      </dl>
      <ul className="b2 t2 plan-dialog-terms">
        {(cardRegistered ? [CARD_AGAIN] : [CARD_FIRST]).map((term) => (
          <li key={term}>{term}</li>
        ))}
        {(change ? CHANGE_TERMS : START_TERMS).map((term) => (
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
          {payAmount(amount)}
        </button>
      </div>
    </Dialog>
  )
}

export default SubscribeDialog