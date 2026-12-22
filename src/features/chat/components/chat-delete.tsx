import { CHAT_DELETE_LABEL } from '../constants'
import Icon from '../../../shared/ui/icon'

const ChatDelete = ({
  admin,
  running,
  onDelete,
}: {
  admin: boolean
  running: boolean
  onDelete: () => void
}) => {
  if (!admin) return null
  return (
    <button type="button" className="hbtn" aria-label={CHAT_DELETE_LABEL} disabled={running} onClick={onDelete}>
      <Icon name="trash" size={20} width={2.2} />
    </button>
  )
}

export default ChatDelete