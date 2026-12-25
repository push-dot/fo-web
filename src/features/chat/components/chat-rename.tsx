import { useEffect, useState, type FormEvent } from 'react'

import Dialog from '../../../shared/ui/dialog'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import { useRenameConversation } from '../api/hooks'
import { CHAT_RENAME_CANCEL, CHAT_RENAME_FIELD, CHAT_RENAME_LABEL, CHAT_RENAME_SAVE, CHAT_TITLE_MAX, chatRenameError } from '../constants'

type RenameProps = { id: string; title: string; revision: number; onClose: () => void }

const ChatRename = ({ id, title, revision, onClose }: RenameProps) => {
  const [value, setValue] = useState(title)
  const rename = useRenameConversation()
  const once = useSingleFlight(rename.mutate)
  const next = value.trim()
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!next) return
    if (next === title) return onClose()
    once({ id, revision, title: next })
  }
  useEffect(() => {
    if (rename.isSuccess) onClose()
  }, [rename.isSuccess])
  return (
    <Dialog label={CHAT_RENAME_LABEL} onClose={onClose} className="confirm">
      <h2 className="h3">{CHAT_RENAME_LABEL}</h2>
      <form className="chat-rename" onSubmit={submit}>
        <label className="field">
          <span>{CHAT_RENAME_FIELD}</span>
          <input autoFocus maxLength={CHAT_TITLE_MAX} value={value} onChange={(event) => setValue(event.target.value)} />
        </label>
        {rename.isError ? (
          <p className="red" role="alert">
            {chatRenameError(rename.error)}
          </p>
        ) : null}
        <div className="sheet-actions">
          <button type="button" className="btn sec" onClick={onClose}>
            {CHAT_RENAME_CANCEL}
          </button>
          <button type="submit" className="btn pri" disabled={!next || rename.isPending} aria-busy={rename.isPending || undefined}>
            {CHAT_RENAME_SAVE}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export default ChatRename
