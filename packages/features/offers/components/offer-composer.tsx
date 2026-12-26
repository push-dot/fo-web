import { useRef, useState, type FormEvent } from 'react'

import Icon from '@web/ui/icon'
import LeaveDialog from '@web/ui/leave-dialog'
import { useUnsavedGuard, useUnsavedStash } from '@web/core/utils/use-unsaved'
import { OFFER_MESSAGE, OFFER_MESSAGE_PLACEHOLDER, OFFER_RESTORED, OFFER_SEND } from '../constants'

type OfferComposerProps = { offerId: string; sending: boolean; onSend: (body: string) => Promise<unknown>; onType: (text: string) => void }

const OfferComposer = ({ offerId, sending, onSend, onType }: OfferComposerProps) => {
  const { key, kept } = useUnsavedStash<string>(`offer:${offerId}`)
  const [draft, setDraft] = useState(() => kept ?? '')
  const busy = useRef(false)
  const body = draft.trim()
  const blocker = useUnsavedGuard(key, draft, body !== '')
  const write = (text: string) => {
    setDraft(text)
    onType(text)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!body || sending || busy.current) return
    busy.current = true
    onSend(body).then(
      () => {
        busy.current = false
        write('')
      },
      () => {
        busy.current = false
      },
    )
  }
  return (
    <>
      <LeaveDialog blocker={blocker} />
      {kept ? (
        <p className="c1 t2" role="status">
          {OFFER_RESTORED}
        </p>
      ) : null}
      <form className="msg-composer" onSubmit={submit}>
        <input className="b1" maxLength={2000} aria-label={OFFER_MESSAGE} placeholder={OFFER_MESSAGE_PLACEHOLDER} value={draft} onChange={(event) => write(event.target.value)} />
        <button type="submit" className="hbtn msg-send" aria-label={OFFER_SEND} disabled={!body || sending}>
          <Icon name="up" size={20} width={2.4} />
        </button>
      </form>
    </>
  )
}

export default OfferComposer
