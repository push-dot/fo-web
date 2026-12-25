import type { ConversationListItem } from '@push/api-client'
import { Link } from 'react-router-dom'
import { relativeTime } from '../../../shared/utils/format'
import { queueAhead } from '../utils/chat-copy'
import { CHAT_NEW, CHAT_RENAME_LABEL } from '../constants'
import Icon from '../../../shared/ui/icon'
import { chatListMark, conversationBusy } from '../utils/chat-list-mark'
import ChatDelete from './chat-delete'

const ChatRoomRow = ({
  conversation,
  active,
  admin = false,
  onDelete = () => undefined,
  onRename,
}: {
  conversation: ConversationListItem
  active: boolean
  admin?: boolean
  onDelete?: (conversation: ConversationListItem) => void
  onRename?: (conversation: ConversationListItem) => void
}) => {
  const mark = chatListMark(conversation.status)
  const author = conversation.createdBy.displayName
  const queued =
    conversation.queuePosition !== null && conversation.queuePosition > 0
      ? queueAhead(conversation.queuePosition)
      : ''
  const meta = [author, queued].filter(Boolean).join(' · ')
  return (
    <div className="chat-room-item">
      <Link
        className={active ? 'chat-link on' : 'chat-link'}
        aria-current={active ? 'page' : undefined}
        to={`/employer/chat/${conversation.id}`}
      >
        <span className="chat-link-title">
          <span className="b2 w7 cap">{conversation.title || CHAT_NEW}</span>
          {mark ? <span className={`badge ${mark.tone}`}>{mark.label}</span> : null}
          <span className="c1 t3">{relativeTime(conversation.updatedAt)}</span>
        </span>
        {meta ? <span className="c1 t3 cap">{meta}</span> : null}
        {conversation.lastLine ? <span className="c1 t3 cap">{conversation.lastLine}</span> : null}
      </Link>
      {onRename ? (
        <button type="button" className="hbtn" aria-label={CHAT_RENAME_LABEL} onClick={() => onRename(conversation)}>
          <Icon name="pencil" size={20} width={2.2} />
        </button>
      ) : null}
      <ChatDelete admin={admin} running={conversationBusy(conversation)} onDelete={() => onDelete(conversation)} />
    </div>
  )
}

export default ChatRoomRow
