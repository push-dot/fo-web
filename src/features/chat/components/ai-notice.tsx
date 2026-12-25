import { hostHref } from '../../../shared/config/hosts'
import {
  AI_NOTICE_CONFIRM,
  AI_NOTICE_FAILED,
  AI_NOTICE_LEAD,
  AI_NOTICE_POLICY,
  AI_NOTICE_ROWS,
  AI_NOTICE_TITLE,
} from '../constants'

const AiNotice = ({
  pending,
  failed,
  onConfirm,
}: {
  pending: boolean
  failed: boolean
  onConfirm: () => void
}) => (
  <section className="chat-notice">
    <h1 className="h3">{AI_NOTICE_TITLE}</h1>
    <p className="b1">{AI_NOTICE_LEAD}</p>
    <dl className="notice-rows">
      {AI_NOTICE_ROWS.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.text}</dd>
        </div>
      ))}
    </dl>
    <a className="text-link" href={hostHref('/privacy')} target="_blank" rel="noreferrer">
      {AI_NOTICE_POLICY}
    </a>
    <button type="button" className="btn pri" disabled={pending} onClick={onConfirm}>
      {AI_NOTICE_CONFIRM}
    </button>
    {failed ? (
      <p className="auth-error" role="alert">
        {AI_NOTICE_FAILED}
      </p>
    ) : null}
  </section>
)

export default AiNotice