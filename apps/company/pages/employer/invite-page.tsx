import type { InvitePreview } from '@push/api-client'
import { ApiError, companiesAcceptInvite, companiesInvitePreview, useMyCompany } from '@web/features/company'
import { brandColor } from '@push/shared'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { authMe, useAuthMe, signOut, AuthAlert, AuthResult, useOAuthStart } from '@web/auth'
import { unanswered } from '@web/core/utils/server-reason'
import { withCleanup } from '@web/core/utils/with-cleanup'
import { saveReturnTo } from '@web/core/session/return-path'
import { sessionStore } from '@web/core/session/session'
import { useSession } from '@web/core/session/use-session'
import { ROLE_NAME } from '@web/features/billing'
import GoogleMark from '@web/ui/google-mark'
import Icon from '@web/ui/icon'
import LoadFail from '@web/ui/load-fail'
import Skeleton from '@web/ui/skeleton'
import { INVITE_ACCEPT_OFFLINE, INVITE_ALREADY_IN_LEAD, inviteAlreadyIn, INVITE_ACCEPT_FAILED, INVITE_ALREADY_MEMBER, INVITE_USED_NEXT, INVITE_USED_WHY, INVITE_DELETING_NEXT, INVITE_DELETING_WHY, INVITE_ACCEPTING, INVITE_CAN, INVITE_EMAIL_ACCEPT, INVITE_EXPIRED_NEXT, INVITE_EXPIRED_TITLE, INVITE_EXPIRED_WHY, INVITE_FACT_COMPANY, INVITE_FACT_EXPIRES, INVITE_FACT_INVITER, INVITE_GOOGLE, INVITE_HAS_ACCOUNT, INVITE_HOME, INVITE_INVALID_NEXT, INVITE_INVALID_TITLE, INVITE_INVALID_WHY, INVITE_KEEP, INVITE_LEAD_OBJECT, INVITE_LEAD_ROLE, INVITE_LEAD_SUBJECT, INVITE_LIMIT, INVITE_LOGIN, INVITE_OTHER_ACCOUNT, INVITE_OTHER_AS, INVITE_OTHER_NEED, INVITE_OTHER_NOW, INVITE_OTHER_PERSONAL, INVITE_OTHER_TITLE, INVITE_PERKS, INVITE_RELOGIN, INVITE_TO_AGENT, INVITE_TO_POSTINGS, INVITE_WELCOME_CAN, INVITE_WELCOME_LEAD, INVITE_WELCOME_ROLE, inviterLabel, invitePreparing, inviteTitle, inviteWelcome } from './constants'
import { ledgerDate } from '@web/features/billing'
import InviteSignup from './invite-signup'

const detailOf = (caught: unknown, key: string) =>
  caught instanceof ApiError && caught.details?.[key] != null ? String(caught.details[key]) : ''
const DEAD_LINK = new Set(['INVALID', 'ACCEPTED', 'COMPANY_DELETING'])

const Perks = ({ title, items }: { title: string; items: readonly string[] }) => (
  <div className="auth-perks">
    <strong>{title}</strong>
    <ul>
      {items.map((perk) => (
        <li key={perk}>
          <Icon name="check" size={16} width={2.6} />
          {perk}
        </li>
      ))}
    </ul>
  </div>
)

const CompanyHead = ({ invite, title, children, done }: { invite: InvitePreview; title: string; children: ReactNode; done?: boolean }) => (
  <div className="auth-center invite">
    <span className="auth-invite-mark">
      <span className="av" style={{ background: brandColor(invite.companyName) }} aria-hidden="true">
        {invite.companyName.slice(0, 1)}
      </span>
      {done ? (
        <span className="auth-invite-done" aria-hidden="true">
          <Icon name="check" size={16} width={3} />
        </span>
      ) : null}
    </span>
    <h1>{title}</h1>
    <p className="auth-mail-copy">{children}</p>
  </div>
)

const InvitePage = () => {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const session = useSession()
  const personal = session?.user.accountType === 'PERSONAL'
  const preview = useQuery({ queryKey: ['invite', token], queryFn: () => companiesInvitePreview(token), retry: false })
  const [accepting, setAccepting] = useState(false)
  const [joined, setJoined] = useState(false)
  const accepted = useRef(false)
  const [acceptError, setAcceptError] = useState<unknown>(null)
  const oauth = useOAuthStart()
  const mismatch = personal || detailOf(acceptError, 'reason') === 'EMAIL_MISMATCH'
  const me = useAuthMe(Boolean(session) && mismatch)
  const failure = preview.error ?? acceptError
  const reason = detailOf(failure, 'reason')

  const used = Boolean(session) && !personal && !joined && (reason === 'ACCEPTED' || reason === 'ALREADY_MEMBER')
  const mine = useMyCompany({ enabled: used, retry: () => false })
  const alreadyIn = used && mine.data && (!preview.data || preview.data.companyName === mine.data.name) ? mine.data : null

  useEffect(() => {
    const current = sessionStore.load()
    if (alreadyIn && current) sessionStore.save({ ...current, user: { ...current.user, companyId: alreadyIn.id, companyRole: alreadyIn.role } })
  }, [alreadyIn?.id, alreadyIn?.role])

  if (preview.isPending || (used && mine.isPending)) return <main className="auth-card" aria-busy="true"><Skeleton rows={4} /></main>

  if (alreadyIn) {
    return (
      <main className="auth-card">
        <AuthResult icon="check" tone="green" title={inviteAlreadyIn(alreadyIn.name)}>
          {INVITE_ALREADY_IN_LEAD}
        </AuthResult>
        <Link className="auth-btn pri" to="/employer/postings">
          {INVITE_TO_POSTINGS}
        </Link>
      </main>
    )
  }

  if (reason === 'EXPIRED') {
    const company = detailOf(failure, 'companyName')
    const inviter = detailOf(failure, 'inviterName')
    const expiresAt = detailOf(failure, 'expiresAt')
    const expiry = expiresAt && !Number.isNaN(Date.parse(expiresAt)) ? ledgerDate(expiresAt) : ''
    const facts = [
      company ? { label: INVITE_FACT_COMPANY, value: company } : null,
      inviter ? { label: INVITE_FACT_INVITER, value: inviter } : null,
      expiry ? { label: INVITE_FACT_EXPIRES, value: expiry } : null,
    ].flatMap((fact) => (fact ? [fact] : []))
    return (
      <main className="auth-card">
        <AuthResult icon="clock" tone="grey" title={INVITE_EXPIRED_TITLE}>
          {INVITE_EXPIRED_WHY}
          <br />
          {INVITE_EXPIRED_NEXT}
        </AuthResult>
        {facts.length ? (
          <dl className="auth-facts plain">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <Link className="auth-btn sec" to="/">
          {INVITE_HOME}
        </Link>
      </main>
    )
  }

  if (DEAD_LINK.has(reason)) {
    return (
      <main className="auth-card">
        <AuthResult icon="link" tone="red" title={INVITE_INVALID_TITLE}>
          {reason === 'ACCEPTED' ? INVITE_USED_WHY : reason === 'COMPANY_DELETING' ? INVITE_DELETING_WHY : INVITE_INVALID_WHY}
          <br />
          {reason === 'ACCEPTED' ? INVITE_USED_NEXT : reason === 'COMPANY_DELETING' ? INVITE_DELETING_NEXT : INVITE_INVALID_NEXT}
        </AuthResult>
        <Link className="auth-btn sec" to="/">
          {INVITE_HOME}
        </Link>
        {session ? null : (
          <p className="auth-foot">
            {INVITE_HAS_ACCOUNT} <Link to="/login?accountType=EMPLOYER">{INVITE_LOGIN}</Link>
          </p>
        )}
      </main>
    )
  }

  if (!preview.data) {
    return (
      <main className="auth-card">
        <LoadFail onRetry={() => void preview.refetch()} />
      </main>
    )
  }

  const invite = preview.data
  const inviter = inviterLabel(invite.inviterName, ROLE_NAME[invite.inviterRole])

  if (joined) {
    return (
      <main className="auth-card">
        <CompanyHead invite={invite} title={inviteWelcome(invite.companyName)} done>
          <b>{invite.email}</b>
          {INVITE_WELCOME_ROLE}
          <br />
          {INVITE_WELCOME_LEAD}
        </CompanyHead>
        <Perks title={INVITE_WELCOME_CAN} items={INVITE_PERKS.slice(0, 2)} />
        <div className="auth-stack tight">
          <Link className="auth-btn pri" to="/employer/postings">
            {INVITE_TO_POSTINGS}
          </Link>
          <Link className="auth-btn sec" to="/employer/chat">
            {INVITE_TO_AGENT}
          </Link>
        </div>
      </main>
    )
  }

  const head = (
    <CompanyHead invite={invite} title={inviteTitle(invite.companyName)}>
      {`${inviter}${INVITE_LEAD_SUBJECT}`}
      <b>{invite.email}</b>
      {INVITE_LEAD_OBJECT}
      <br />
      {INVITE_LEAD_ROLE}
    </CompanyHead>
  )

  if (mismatch) {
    return (
      <main className="auth-card">
        {head}
        <AuthAlert
          tone="orange"
          title={INVITE_OTHER_TITLE}
          detail={
            <>
              {INVITE_OTHER_NOW}
              <b>{me.data?.email || (personal ? INVITE_OTHER_PERSONAL : INVITE_OTHER_ACCOUNT)}</b>
              {INVITE_OTHER_AS}
              <b>{invite.email}</b>
              {INVITE_OTHER_NEED}
            </>
          }
        />
        <div className="auth-stack tight">
          <button
            type="button"
            className="auth-btn pri"
            onClick={async () => {
              await signOut()
              saveReturnTo(`/invites/${token}`)
              navigate('/login?accountType=EMPLOYER')
            }}
          >
            {INVITE_RELOGIN}
          </button>
          <Link className="auth-btn sec" to="/">
            {INVITE_KEEP}
          </Link>
        </div>
        <p className="auth-hint center">{INVITE_LIMIT}</p>
      </main>
    )
  }

  const accept = async () => {
    setAcceptError(null)
    setAccepting(true)
    await withCleanup(async () => {
      try {
        if (!accepted.current) await companiesAcceptInvite(token)
        accepted.current = true
        const account = await authMe()
        const current = sessionStore.load()
        if (current) sessionStore.save({ ...current, user: { ...current.user, companyId: account.companyId, companyRole: account.companyRole } })
        setJoined(true)
      } catch (caught) {
        setAcceptError(caught)
      }
    }, () => setAccepting(false))
  }
  const returnHere = () => saveReturnTo(`/invites/${token}`)

  if (!session) {
    return (
      <main className="auth-card">
        {head}
        <Perks title={INVITE_CAN} items={INVITE_PERKS} />
        <InviteSignup token={token} email={invite.email} recheck={() => preview.refetch()} />
        <p className="auth-foot">
          {INVITE_HAS_ACCOUNT}{' '}
          <Link to="/login?accountType=EMPLOYER" onClick={returnHere}>
            {INVITE_LOGIN}
          </Link>
        </p>
        <div className="auth-stack tight">
          <button
            type="button"
            className={oauth.pending ? 'auth-btn line dis' : 'auth-btn line'}
            disabled={oauth.pending}
            onClick={() => {
              returnHere()
              void oauth.start('google', 'EMPLOYER')
            }}
          >
            <GoogleMark />
            {INVITE_GOOGLE}
          </button>
        </div>
        <p className="auth-hint center">{INVITE_LIMIT}</p>
      </main>
    )
  }

  return (
    <main className="auth-card">
      {head}
      <Perks title={INVITE_CAN} items={INVITE_PERKS} />
      {acceptError ? (
        <p className="auth-error" role="alert">
          {reason === 'ALREADY_MEMBER' ? INVITE_ALREADY_MEMBER : unanswered(acceptError) ? INVITE_ACCEPT_OFFLINE : INVITE_ACCEPT_FAILED}
        </p>
      ) : null}
      <div className="auth-stack tight">
        <button type="button" className="auth-btn pri" disabled={accepting} aria-busy={accepting || undefined} onClick={() => void accept()}>
          {accepting ? (
            <>
              <span className="auth-spin" aria-hidden="true" />
              {INVITE_ACCEPTING}
            </>
          ) : (
            INVITE_EMAIL_ACCEPT
          )}
        </button>
      </div>
      <p className="auth-hint center">{accepting ? invitePreparing(invite.companyName) : INVITE_LIMIT}</p>
    </main>
  )
}

export default InvitePage
