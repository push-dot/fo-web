import { useQueryClient, useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { createPortal } from 'react-dom'

import ConfirmDialog from '../../../shared/ui/confirm-dialog'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import { COMMENT_MAX, DISCARD_COPY, EDIT_COPY } from '../constants'
import { editFailure } from '../utils/edit'

type Props = { initial: string; onSave: (body: string) => Promise<unknown>; onClose: () => void; onType?: (text: string) => void }

const CommentEdit = ({ initial, onSave, onClose, onType }: Props) => {
  const queryClient = useQueryClient()
  const [text, setText] = useState(initial)
  const [leaving, setLeaving] = useState(false)
  const dirty = text.trim() !== initial.trim()
  const close = () => {
    onType?.('')
    onClose()
    void queryClient.invalidateQueries({ queryKey: ['comments'] })
  }
  const save = useMutation({ mutationFn: onSave, onSuccess: close })
  const saveOnce = useSingleFlight<string>(save.mutate)
  return (
    <form
      className="cm-edit"
      onSubmit={(event) => {
        event.preventDefault()
        if (!dirty) close()
        else if (text.trim()) saveOnce(text.trim())
      }}
    >
      <label className="reply-box b1">
        <textarea
          aria-label={EDIT_COPY.field}
          autoFocus
          rows={2}
          value={text}
          maxLength={COMMENT_MAX}
          onChange={(event) => {
            setText(event.target.value)
            onType?.(event.target.value)
          }}
        />
      </label>
      {save.isError ? (
        <span className="auth-error" role="alert">
          {editFailure(save.error, 'comment')}
        </span>
      ) : null}
      <span className="reply-actions">
        <button type="button" className="btn sec sm" onClick={() => (dirty ? setLeaving(true) : close())}>
          {EDIT_COPY.cancel}
        </button>
        <button type="submit" className="btn pri sm" disabled={!text.trim() || save.isPending}>
          {EDIT_COPY.save}
        </button>
      </span>
      {leaving
        ? createPortal(
            <ConfirmDialog
              title={DISCARD_COPY.title}
              body={DISCARD_COPY.body}
              confirmLabel={DISCARD_COPY.confirm}
              cancelLabel={DISCARD_COPY.cancel}
              danger
              onConfirm={close}
              onClose={() => setLeaving(false)}
            />,
            document.querySelector('.browser') ?? document.body,
          )
        : null}
    </form>
  )
}

export default CommentEdit
