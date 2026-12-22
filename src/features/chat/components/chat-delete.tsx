import { useState } from 'react'
import { useDeleteConversation } from '../api/hooks'
import { CHAT_DELETE_BODY, CHAT_DELETE_CONFIRM, CHAT_DELETE_LABEL, CHAT_DELETE_TITLE, chatDeleteError } from '../constants'
import ConfirmDialog from '../../../shared/ui/confirm-dialog'
import Icon from '../../../shared/ui/icon'

type DeleteProps = {
  conversationId: string
  running: boolean
  onDeleted: () => void
}

const ChatDeleteButton = ({ conversationId, running, onDeleted }: DeleteProps) => {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const remove = useDeleteConversation()

  const close = () => {
    setOpen(false)
    setError(null)
    remove.reset()
  }

  return (
    <>
      <button
        type="button"
        className="hbtn"
        aria-label={CHAT_DELETE_LABEL}
        disabled={running}
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
      >
        <Icon name="trash" size={20} width={2.2} />
      </button>
      {open ? (
        <ConfirmDialog
          title={CHAT_DELETE_TITLE}
          body={
            <div>
              <p>{CHAT_DELETE_BODY}</p>
              {error ? (
                <p className="red" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          }
          confirmLabel={CHAT_DELETE_CONFIRM}
          danger
          busy={remove.isPending}
          onConfirm={() => {
            setError(null)
            remove.mutate(conversationId, {
              onSuccess: () => {
                setOpen(false)
                onDeleted()
              },
              onError: (caught) => setError(chatDeleteError(caught)),
            })
          }}
          onClose={close}
        />
      ) : null}
    </>
  )
}

const ChatDelete = ({ admin, ...props }: DeleteProps & { admin: boolean }) =>
  admin ? <ChatDeleteButton {...props} /> : null

export default ChatDelete