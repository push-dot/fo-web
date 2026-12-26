import type { CompanyInvite, CompanyMember } from '@push/api-client'
import { ApiError, useMyCompany, useCompanyInvites, useCompanyMembers, companiesCancelInvite, companiesRemoveMember, companiesResendInvite, companiesTransferAdmin, inviteHint, SEAT_FULL_TITLE, memberActionError, INVITE_DIALOG_TITLE, INVITE_REVOKE, REMOVE_MEMBER, ROLE_ADMIN, ROLE_MEMBER, seatPlan, VERIFY_LINK, InviteDialog, InviteRow, MemberRow } from '@web/features/company'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { useSession } from '@web/core/session/use-session'
import { PLAN_NAME, canInvite } from '@web/features/billing'
import ConfirmDialog from '@web/ui/confirm-dialog'
import Icon from '@web/ui/icon'
import ErrorState from '@web/ui/error-state'
import Toast, { useToast } from '@web/ui/toast'
import { MySide } from '@web/features/profile'
import { COMPANY_MISSING, INVITE_RESENT, INVITE_REVOKE_BODY, INVITE_REVOKED, INVITE_SENT, INVITES_FAILED, MEMBERS_ADMIN_CAN, MEMBERS_FAILED, MEMBERS_LOADING, MEMBERS_MEMBER_CAN, MEMBERS_PERM_TITLE, MEMBERS_TITLE, SEAT_FULL_PLANS, TRANSFER_CONFIRM, adminOnlyNote, inviteExpiry, removeBody, removeTitle, revokeTitle, seatCount, seatFullBody, transferBody, transferTitle } from './constants'
import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { readFailed } from '@web/core/utils/server-reason'

type Pending = { kind: 'remove' | 'transfer'; member: CompanyMember } | { kind: 'revoke'; invite: CompanyInvite }

const nameOf = (member: CompanyMember) => member.displayName || member.email.split('@')[0] || member.email

const MembersPage = () => {
  const session = useSession()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [inviting, setInviting] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const companyQuery = useMyCompany()
  const membersQuery = useCompanyMembers()
  const isAdmin = companyQuery.data?.role === 'ADMIN'
  const invitesQuery = useCompanyInvites()
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['company', 'me'] }),
      queryClient.invalidateQueries({ queryKey: ['company', 'members'] }),
      queryClient.invalidateQueries({ queryKey: ['company', 'invites'] }),
    ])
  }
  const fail = (error: unknown, member = false) => {
    toast.show(memberActionError(error, member), { tone: 'err' })
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) void refresh()
  }
  const change = useMutation({
    mutationFn: async (next: Pending) => {
      if (next.kind === 'revoke') return companiesCancelInvite(next.invite.id)
      return next.kind === 'remove' ? companiesRemoveMember(next.member.userId) : companiesTransferAdmin(next.member.userId)
    },
    onSuccess: async (_, next) => {
      if (next.kind === 'revoke') toast.show(INVITE_REVOKED)
      await refresh()
    },
    onError: (error, next) => fail(error, next.kind !== 'revoke'),
    onSettled: () => setPending(null),
  })
  const resend = useMutation({
    mutationFn: (invite: CompanyInvite) => companiesResendInvite(invite.id),
    onSuccess: async () => {
      toast.show(INVITE_RESENT)
      await queryClient.invalidateQueries({ queryKey: ['company', 'invites'] })
    },
    onError: (error) => fail(error),
  })
  const changeOnce = useSingleFlight<Pending>(change.mutate)
  const resendOnce = useSingleFlight<CompanyInvite>(resend.mutate)
  const frame = (body: ReactNode) => (
    <main className="page my-layout">
      <MySide />
      <div className="my-main member-main">{body}</div>
    </main>
  )
  if (readFailed(companyQuery) || readFailed(membersQuery)) {
    const missing = companyQuery.error instanceof ApiError && companyQuery.error.code === 'NOT_FOUND'
    return frame(
      <>
        <h1 className="h1">{MEMBERS_TITLE}</h1>
        <p className="b1">{missing ? COMPANY_MISSING : MEMBERS_FAILED}</p>
        {missing ? (
          <Link className="text-link" to="/employer/verify">
            {VERIFY_LINK}
          </Link>
        ) : null}
      </>,
    )
  }
  if (!companyQuery.data || !membersQuery.data) {
    return frame(
      <p className="b2 t3" aria-busy="true">
        {MEMBERS_LOADING}
      </p>,
    )
  }
  const company = companyQuery.data
  const members = membersQuery.data
  const invites = invitesQuery.data ?? []
  const full = !canInvite(company.plan, company.seats.used)
  const plan = seatPlan(company.plan)
  const hint = isAdmin && !plan ? inviteHint(company.plan, company.seats.used, true) : null
  const admin = members.find((member) => member.role === 'ADMIN')
  const busy = change.isPending || resend.isPending
  const target = pending && pending.kind !== 'revoke' ? nameOf(pending.member) : ''
  return frame(
    <>
      <h1 className="h1">{MEMBERS_TITLE}</h1>
      <div className="member-bar">
        <p className="b2 t3">{seatCount(company.seats.used, company.seats.limit, company.plan ? PLAN_NAME[company.plan] : null)}</p>
        {isAdmin ? (
          <button type="button" className="btn pri sm" disabled={full} onClick={() => setInviting(true)}>
            <Icon name="plus" size={16} width={2.4} />
            {INVITE_DIALOG_TITLE}
          </button>
        ) : null}
      </div>
      {isAdmin && full && plan ? (
        <div className="seat-banner">
          <span className="red">
            <Icon name="warn" size={20} />
          </span>
          <span className="seat-copy">
            <span className="b2 w7">{SEAT_FULL_TITLE}</span>
            <span className="c1 t2">{seatFullBody(plan)}</span>
          </span>
          <Link className="btn sec sm" to="/employer/plans">
            {SEAT_FULL_PLANS}
          </Link>
        </div>
      ) : null}
      {hint ? <p className="b2 t3">{hint}</p> : null}
      {isAdmin ? null : (
        <p className="member-info c1 t2">
          <Icon name="info" size={18} className="t3" />
          <span>{adminOnlyNote(admin ? nameOf(admin) : undefined)}</span>
        </p>
      )}
      <ul className="member-list box">
        {members.map((member) => {
          const own = member.userId === session?.user.id
          const manage = isAdmin && !own
          return (
            <MemberRow
              key={member.userId}
              name={nameOf(member)}
              email={member.email}
              roleLabel={member.role === 'ADMIN' ? ROLE_ADMIN : ROLE_MEMBER}
              admin={member.role === 'ADMIN'}
              self={own}
              busy={busy}
              onRemove={manage ? () => setPending({ kind: 'remove', member }) : undefined}
              onTransfer={manage ? () => setPending({ kind: 'transfer', member }) : undefined}
            />
          )
        })}
        {invites.map((invite) => (
          <InviteRow
            key={invite.id}
            expiry={inviteExpiry(invite.email, invite.expiresAt)}
            busy={busy}
            onResend={isAdmin ? () => resendOnce(invite) : undefined}
            onRevoke={isAdmin ? () => setPending({ kind: 'revoke', invite }) : undefined}
          />
        ))}
      </ul>
      {invitesQuery.isError ? <ErrorState title={INVITES_FAILED} onRetry={() => void invitesQuery.refetch()} /> : null}
      <section className="card perm">
        <p className="b2 w7">{MEMBERS_PERM_TITLE}</p>
        <p className="c1 t2">
          <b>{ROLE_ADMIN}</b> · {MEMBERS_ADMIN_CAN}
          <br />
          <b>{ROLE_MEMBER}</b> · {MEMBERS_MEMBER_CAN}
        </p>
      </section>
      {inviting ? (
        <InviteDialog
          company={company}
          refresh={refresh}
          onClose={() => setInviting(false)}
          onSent={() => {
            setInviting(false)
            toast.show(INVITE_SENT)
          }}
        />
      ) : null}
      {pending?.kind === 'remove' ? (
        <ConfirmDialog
          title={removeTitle(target)}
          body={removeBody(company.name, target)}
          confirmLabel={REMOVE_MEMBER}
          danger
          busy={change.isPending}
          onConfirm={() => changeOnce(pending)}
          onClose={() => setPending(null)}
        />
      ) : null}
      {pending?.kind === 'transfer' ? (
        <ConfirmDialog
          title={transferTitle(target)}
          body={transferBody(target, session?.user.displayName ?? '')}
          confirmLabel={TRANSFER_CONFIRM}
          busy={change.isPending}
          onConfirm={() => changeOnce(pending)}
          onClose={() => setPending(null)}
        />
      ) : null}
      {pending?.kind === 'revoke' ? (
        <ConfirmDialog
          title={revokeTitle(pending.invite.email)}
          body={INVITE_REVOKE_BODY}
          confirmLabel={INVITE_REVOKE}
          danger
          busy={change.isPending}
          onConfirm={() => changeOnce(pending)}
          onClose={() => setPending(null)}
        />
      ) : null}
      <Toast message={toast.message} tone={toast.tone} />
    </>,
  )
}

export default MembersPage
