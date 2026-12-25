import { useRef, useState, type FormEvent } from 'react'

import Icon from '../../../shared/ui/icon'
import { OFFER_MESSAGE, OFFER_MESSAGE_PLACEHOLDER, OFFER_SEND } from '../constants'

type OfferComposerProps = { sending: boolean; onSend: (body: string) => Promise<unknown>; onType: (text: string) => void }

const OfferComposer = ({ sending, onSend, onType }: OfferComposerProps) => {
  const [draft, setDraft] = useState('')
  const busy = useRef(false)
  const body = draft.trim()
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
    <form className="msg-composer" onSubmit={submit}>
      <input className="b1" maxLength={2000} aria-label={OFFER_MESSAGE} placeholder={OFFER_MESSAGE_PLACEHOLDER} value={draft} onChange={(event) => write(event.target.value)} />
      <button type="submit" className="hbtn msg-send" aria-label={OFFER_SEND} disabled={!body || sending}>
        <Icon name="up" size={20} width={2.4} />
      </button>
    </form>
  )
}

export default OfferComposer
