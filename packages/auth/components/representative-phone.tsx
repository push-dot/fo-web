import { useId, useState, type FormEvent } from 'react'

import { unanswered } from '@web/core/utils/server-reason'
import { withCleanup } from '@web/core/utils/with-cleanup'
import { CODE_SEND_LATER, PHONE_SEND, SMS_SEND_UNKNOWN, REP_PHONE_LABEL, REP_PHONE_LEAD, REP_PHONE_TITLE, SMS_UNAVAILABLE } from './copy'
import { formatPhone, validPhone } from '../utils/phone'

const sendFailure = (caught: unknown) =>
  unanswered(caught) ? SMS_SEND_UNKNOWN : (caught as { code?: string } | null)?.code === 'RATE_LIMITED' ? CODE_SEND_LATER : SMS_UNAVAILABLE

const RepresentativePhone = ({
  initial = '',
  onSend,
  onType,
}: {
  initial?: string
  onSend: (phone: string) => Promise<void>
  onType?: (phone: string) => void
}) => {
  const [phone, setPhone] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const errorId = useId()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validPhone(phone) || pending) return
    setError(null)
    setPending(true)
    await withCleanup(async () => {
      try {
        await onSend(phone)
      } catch (caught) {
        setError(sendFailure(caught))
      }
    }, () => setPending(false))
  }

  return (
    <main className="auth-card">
      <header className="auth-lead">
        <h1>{REP_PHONE_TITLE}</h1>
        <p>{REP_PHONE_LEAD}</p>
      </header>
      <form className="auth-stack" onSubmit={(event) => void submit(event)}>
        <span className="auth-control">
          <input
            autoFocus
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={phone}
            placeholder="010-0000-0000"
            aria-label={REP_PHONE_LABEL}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              const typed = formatPhone(event.target.value)
              setPhone(typed)
              onType?.(typed)
            }}
          />
        </span>
        {error ? (
          <p id={errorId} className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" aria-busy={pending} className={validPhone(phone) ? 'auth-btn pri' : 'auth-btn pri dis'} disabled={pending}>
          {PHONE_SEND}
        </button>
      </form>
    </main>
  )
}

export default RepresentativePhone
