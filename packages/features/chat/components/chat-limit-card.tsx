import { Link } from 'react-router-dom'
import Icon from '@web/ui/icon'
import { CHAT_BUY, CHAT_UPGRADE, LIMIT_ADMIN_ONLY, LIMIT_TITLE, LIMIT_TITLE_EMPTY } from '../utils/chat-copy'
import { CHAT_CREDITS_CLOSED } from '../constants'
import { refillLine, type CreditState } from '@web/features/billing'

const Action = ({ label, primary, admin }: { label: string; primary: boolean; admin: boolean }) => {
  const className = primary ? 'btn pri sm' : 'btn sec sm chat-limit-sec'
  return admin ? (
    <Link className={className} to="/employer/plans">
      {label}
    </Link>
  ) : (
    <button type="button" className={className} disabled>
      {label}
    </button>
  )
}

const ChatLimitCard = ({
  ultra,
  admin,
  payable,
  credits,
  refillsAt,
}: {
  ultra: boolean
  admin: boolean
  payable: boolean
  credits: CreditState
  refillsAt: string | undefined
}) => {
  const title = (credits === 'empty' ? LIMIT_TITLE_EMPTY : LIMIT_TITLE)[ultra ? 'ultra' : 'plan']
  const refill = refillLine(refillsAt)
  return (
    <div className="chat-limit" role="status">
      <span className="chat-limit-icon">
        <Icon name="gauge" size={22} />
      </span>
      <span className="chat-limit-copy">
        <span className="b1 w7">
          {payable ? title : CHAT_CREDITS_CLOSED}
        </span>
        {refill ? <span className="c1 t3">{refill}</span> : null}
        {payable ? (
          <span className="chat-limit-actions">
            {ultra ? null : <Action label={CHAT_UPGRADE} primary admin={admin} />}
            <Action label={CHAT_BUY} primary={ultra} admin={admin} />
          </span>
        ) : null}
        {payable && !admin ? <span className="c1 t3">{LIMIT_ADMIN_ONLY}</span> : null}
      </span>
    </div>
  )
}

export default ChatLimitCard
