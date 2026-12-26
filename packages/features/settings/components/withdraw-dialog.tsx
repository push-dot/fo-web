import { ApiError } from '../api'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { authMe, useSignOut } from '@web/auth'
import { leaving } from '@web/core/session/session'
import { useSession } from '@web/core/session/use-session'
import { meDeleteAccount } from '../api/fetchers'
import ConfirmDialog from '@web/ui/confirm-dialog'
import Icon from '@web/ui/icon'
import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { ADMIN_TRANSFER, DELETE_FAILED, DELETE_NOT_BACK, DELETE_NOT_BACK_ADMIN, DELETE_RETENTION, DELETE_SUBSCRIPTION, DELETE_UNCONFIRMED, REAUTH, WITHDRAW_CONFIRM, WITHDRAW_TITLE } from '../constants'

const unanswered = (error: unknown) => error instanceof ApiError && error.status === 0

const WithdrawDialog = ({ subscriptionNote, onClose }: { subscriptionNote: boolean; onClose: () => void }) => {
  const navigate = useNavigate()
  const signOut = useSignOut()
  const [failure, setFailure] = useState<string | null>(null)
  const lost = useRef(false)
  const admin = useSession()?.user.companyRole === 'ADMIN'
  const [adminBlocked, setAdminBlocked] = useState(false)
  const [reauth, setReauth] = useState(false)
  const withdraw = useMutation({
    mutationFn: async () => {
      if (lost.current) leaving.note()
      try {
        await meDeleteAccount()
      } catch (error) {
        if (!unanswered(error)) throw error
        lost.current = true
        leaving.note()
        await authMe().then(leaving.forget, () => {})
        throw error
      }
    },
    onSuccess: () => signOut({ revoke: false }),
    onError: (error) => {
      if (error instanceof ApiError && error.status !== 0 && error.status !== 401) leaving.forget()
      if (error instanceof ApiError && error.code === 'ADMIN_TRANSFER_REQUIRED') setAdminBlocked(true)
      else if (error instanceof ApiError && error.code === 'REAUTH_REQUIRED') setReauth(true)
      else setFailure(unanswered(error) ? DELETE_UNCONFIRMED : DELETE_FAILED)
    },
  })
  const confirm = useSingleFlight<void>(withdraw.mutate)
  if (reauth) {
    return (
      <ConfirmDialog
        title={REAUTH.title}
        body={REAUTH.body}
        cancelLabel={REAUTH.close}
        confirmLabel={REAUTH.action}
        onConfirm={() => void signOut()}
        onClose={onClose}
      />
    )
  }
  if (adminBlocked) {
    return (
      <ConfirmDialog
        title={ADMIN_TRANSFER.title}
        body={ADMIN_TRANSFER.body}
        cancelLabel={ADMIN_TRANSFER.close}
        confirmLabel={ADMIN_TRANSFER.action}
        onConfirm={() => navigate('/employer/members')}
        onClose={onClose}
      />
    )
  }
  return (
    <ConfirmDialog
      title={WITHDRAW_TITLE}
      danger
      busy={withdraw.isPending}
      lockWhileBusy
      confirmLabel={WITHDRAW_CONFIRM}
      onConfirm={() => confirm()}
      onClose={onClose}
      body={
        <div className="withdraw-body">
          {subscriptionNote ? (
            <p className="withdraw-warn">
              <Icon name="warn" size={20} />
              <span className="b2">{DELETE_SUBSCRIPTION}</span>
            </p>
          ) : null}
          <p>{DELETE_RETENTION}</p>
          <p>{admin ? DELETE_NOT_BACK_ADMIN : DELETE_NOT_BACK}</p>
          {failure ? (
            <p className="auth-error" role="alert">
              {failure}
            </p>
          ) : null}
        </div>
      }
    />
  )
}

export default WithdrawDialog
