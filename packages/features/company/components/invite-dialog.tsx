import type { Company } from '@push/api-client'
import { ApiError } from '../api'
import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'

import { companiesInvite } from '../api/fetchers'
import { serverReason, unanswered } from '@web/core/utils/server-reason'
import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { inviteHint } from '../utils/invite-hint'
import { isFreeMail } from '@web/core/utils/free-mail'
import { inviteLimitCopy, INVITE_BAD_MAIL, INVITE_CANCEL, INVITE_DIALOG_TITLE, INVITE_EMAIL, INVITE_FAILED_SEND, INVITE_FREE_MAIL, INVITE_SEND_UNKNOWN, INVITE_SUBMIT, MEMBERS_ADMIN_ONLY, MEMBERS_CLOSE, inviteFullNote, inviteLead, seatPlan } from '../constants'
import { canInvite } from '@web/features/billing'
import Dialog from '@web/ui/dialog'
import Icon from '@web/ui/icon'

const COMPLETE_MAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/

const InviteDialog = ({ company, refresh, onClose, onSent }: { company: Company; refresh: () => Promise<void>; onClose: () => void; onSent: () => void }) => {
  const [email, setEmail] = useState('')
  const [failed, setFailed] = useState<string | null>(null)
  const [freeMail, setFreeMail] = useState(false)
  const [incomplete, setIncomplete] = useState(false)
  const fieldError = incomplete ? INVITE_BAD_MAIL : freeMail ? INVITE_FREE_MAIL : null
  const open = canInvite(company.plan, company.seats.used)
  const plan = seatPlan(company.plan)
  const note = open ? null : plan ? inviteFullNote(plan) : inviteHint(company.plan, company.seats.used, true)
  const invite = useMutation({
    mutationFn: (next: string) => companiesInvite(next),
    onSuccess: async () => {
      await refresh()
      onSent()
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.code === 'FREE_MAIL_DOMAIN') {
        setFreeMail(true)
        setFailed(null)
        return
      }
      const forbidden = error instanceof ApiError && error.status === 403
      if (forbidden && error.code === 'FORBIDDEN') setFailed(MEMBERS_ADMIN_ONLY)
      else setFailed(forbidden && error.code === 'SEAT_LIMIT' ? null : (serverReason(error) ?? (unanswered(error) ? INVITE_SEND_UNKNOWN : INVITE_FAILED_SEND)))
      if (forbidden || unanswered(error)) await refresh()
    },
  })
  const inviteOnce = useSingleFlight<string>(invite.mutate)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = email.trim()
    if (!next || !open || invite.isPending) return
    if (!COMPLETE_MAIL.test(next)) {
      setIncomplete(true)
      return
    }
    if (isFreeMail(next)) {
      setFreeMail(true)
      return
    }
    inviteOnce(next)
  }
  return (
    <Dialog label={INVITE_DIALOG_TITLE} onClose={onClose} wide>
      <div className="invite-head">
        <span className="invite-title">
          <h2 className="h2">{INVITE_DIALOG_TITLE}</h2>
          <p className="b2 t3">{inviteLead(company.name)}</p>
        </span>
        <button type="button" className="invite-x" aria-label={MEMBERS_CLOSE} onClick={onClose}>
          <Icon name="close" size={18} width={2.2} />
        </button>
      </div>
      <form className="invite-form" noValidate onSubmit={submit}>
        <label className={fieldError ? 'field err' : 'field'}>
          <span>{INVITE_EMAIL}</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            aria-invalid={fieldError ? true : undefined}
            onChange={(event) => {
              setEmail(event.target.value)
              setFreeMail(false)
              setIncomplete(false)
              setFailed(null)
            }}
          />
          {fieldError ? (
            <span className="auth-error" role="alert">
              {fieldError}
            </span>
          ) : null}
        </label>
        {note ? (
          <p className="seat-note c1 t2">
            <Icon name="warn" size={18} />
            <span>{note}</span>
          </p>
        ) : (
          <p className="c1 t3">{inviteLimitCopy(company.seats.used, company.seats.limit)}</p>
        )}
        {failed ? (
          <p className="auth-error" role="alert">
            {failed}
          </p>
        ) : null}
        <div className="sheet-actions">
          <button type="button" className="btn sec" onClick={onClose}>
            {INVITE_CANCEL}
          </button>
          <button type="submit" className="btn pri" disabled={!open || email.trim().length === 0 || invite.isPending}>
            {INVITE_SUBMIT}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export default InviteDialog
