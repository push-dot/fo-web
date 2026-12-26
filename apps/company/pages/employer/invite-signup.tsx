import { ApiError, AuthPasswordField, authEmailSignupInvite, passwordError, passwordRefusal } from '@web/auth'
import { shownVersion, useLegalStatus } from '@web/core/api/legal'
import { saveReturnTo } from '@web/core/session/return-path'
import { sessionStore } from '@web/core/session/session'
import { EMAIL_LABEL, PASSWORD_HINT, PASSWORD_LABEL } from '@web/pages/login/constants'
import { NameField, TermsConsent } from '@web/pages/login/signup-fields'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { INVITE_JOIN, INVITE_JOINING, INVITE_JOIN_DEAD, INVITE_JOIN_FAILED, INVITE_JOIN_LIMIT, INVITE_JOIN_NAME, INVITE_JOIN_PERSONAL, INVITE_JOIN_TAKEN, INVITE_JOIN_TAKEN_LOGIN, INVITE_JOIN_TERMS } from './constants'

type Failure = { at: 'name' | 'password' | 'form' | 'taken'; text: string }

const failureOf = (caught: unknown): Failure => {
  if (!(caught instanceof ApiError)) return { at: 'form', text: INVITE_JOIN_FAILED }
  const refused = passwordRefusal(caught)
  if (refused) return { at: 'password', text: refused }
  if (caught.status === 429) return { at: 'form', text: INVITE_JOIN_LIMIT }
  if (caught.code === 'EMAIL_TAKEN') {
    return caught.details?.accountType === 'PERSONAL' ? { at: 'form', text: INVITE_JOIN_PERSONAL } : { at: 'taken', text: INVITE_JOIN_TAKEN }
  }
  if (caught.status !== 400) return { at: 'form', text: INVITE_JOIN_FAILED }
  const field = caught.details?.field
  if (field === 'displayName') return { at: 'name', text: INVITE_JOIN_NAME }
  return { at: 'form', text: field === 'agreeTerms' || field === 'termsVersion' ? INVITE_JOIN_TERMS : INVITE_JOIN_FAILED }
}

const InviteSignup = ({ token, email, recheck }: { token: string; email: string; recheck: () => Promise<unknown> }) => {
  const navigate = useNavigate()
  const version = shownVersion(useLegalStatus().data)
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState('')
  const [failure, setFailure] = useState<Failure | null>(null)
  const [pending, setPending] = useState(false)
  const signIn = () => saveReturnTo(`/invites/${token}`)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const invalid = passwordError(password)
    if (invalid) return setFailure({ at: 'password', text: invalid })
    setFailure(null)
    setPending(true)
    try {
      sessionStore.save(await authEmailSignupInvite({ token, displayName, password, agreeTerms: true, termsVersion: agreed }))
      navigate('/', { replace: true })
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        await recheck()
        setFailure({ at: 'form', text: INVITE_JOIN_DEAD })
      } else setFailure(failureOf(caught))
      setPending(false)
    }
  }

  return (
    <form className="auth-stack" onSubmit={(event) => void submit(event)}>
      <label className="auth-block">
        <span className="auth-label">{EMAIL_LABEL}</span>
        <span className="auth-control">
          <input type="email" value={email} readOnly autoComplete="username" />
        </span>
      </label>
      <NameField value={displayName} onChange={setDisplayName} error={failure?.at === 'name' ? failure.text : null} />
      <AuthPasswordField
        label={PASSWORD_LABEL}
        value={password}
        onChange={(value) => {
          setPassword(value)
          if (failure?.at === 'password') setFailure(null)
        }}
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        error={failure?.at === 'password' ? failure.text : null}
      />
      <TermsConsent checked={agreed !== ''} onChange={(checked) => setAgreed(checked ? version : '')} version={agreed || version} />
      {failure?.at === 'form' || failure?.at === 'taken' ? (
        <p className="auth-error" role="alert">
          {failure.text}
        </p>
      ) : null}
      {failure?.at === 'taken' ? (
        <Link className="auth-btn sec" to="/login?accountType=EMPLOYER" onClick={signIn}>
          {INVITE_JOIN_TAKEN_LOGIN}
        </Link>
      ) : null}
      <button type="submit" aria-busy={pending} className={!agreed || pending ? 'auth-btn pri dis' : 'auth-btn pri'} disabled={!agreed || pending}>
        {pending ? INVITE_JOINING : INVITE_JOIN}
      </button>
    </form>
  )
}

export default InviteSignup
