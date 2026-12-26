import type { AccountType, Session } from '@push/api-client'
import { ApiError, AccountTypeControl, AuthAlert, AuthPasswordField, AuthProviderButton, authEmailLogin, LOGIN_FAILED_COPY, LOGIN_UNREACHABLE_COPY, PROVIDER_NAME, VERIFY_MAIL_RESEND, useOAuthStart, useNextParam, PhoneConsent, PhoneFlow, termsOutcome, type LoginState, pathAfterAuth } from '@web/auth'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { withCleanup } from '@web/core/utils/with-cleanup'
import { takeReturnTo } from '@web/core/session/return-path'
import { leaving, sessionStore } from '@web/core/session/session'
import { currentSide } from '@web/core/config/side'
import { loginProviders } from '@web/auth'
import Dialog from '@web/ui/dialog'
import GoogleMark from '@web/ui/google-mark'
import { APPLE_APP_NOTE, BAD_CREDENTIALS_COPY, EMAIL_OR, EMPLOYER_EMAIL_LABEL, EMPLOYER_INVITE_NOTE, FORGOT_COPY, GOOGLE_CONTINUE, LEFT_UNSURE_NOTE, LOGIN_EMPLOYER_LEAD, LOGIN_EMPLOYER_TITLE, LOGIN_PERSONAL_LEAD, LOGIN_PERSONAL_TITLE, LOGIN_SUBMIT_COPY, OTHER_METHOD, PASSWORD_LABEL, SESSION_ENDED_NOTE, SIGNUP_LINK_COPY, SOCIAL_FAIL_CONFIRM, SOCIAL_FAIL_DETAIL, SOCIAL_FAIL_TAIL, UNVERIFIED_TAIL, UNVERIFIED_TITLE } from './constants'

const SIDE_TYPE = { personal: 'PERSONAL', company: 'EMPLOYER', both: null } as const

const LoginPage = ({ initialType }: { initialType?: AccountType }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  useNextParam()
  const [accountType, setAccountType] = useState<AccountType>(
    initialType ?? ((SIDE_TYPE[currentSide() ?? 'both'] ?? params.get('accountType') ?? sessionStore.expiredType()) === 'EMPLOYER' ? 'EMPLOYER' : 'PERSONAL'),
  )
  const [phone, setPhone] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [unverified, setUnverified] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [consent, setConsent] = useState<Session | null>(null)
  const oauth = useOAuthStart()
  const returned = (location.state as LoginState)?.failed ?? null
  const failed = oauth.failed ?? returned
  const redirected = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const hadFailed = useRef(false)
  const employer = accountType === 'EMPLOYER'
  const leftUnsure = leaving.unsure() && !sessionStore.load()

  useEffect(leaving.shown, [])

  useEffect(() => {
    if (redirected.current) return
    const current = sessionStore.load()
    if (!current) return
    redirected.current = true
    navigate(pathAfterAuth(takeReturnTo(), current), { replace: true })
  }, [navigate])

  const leave = (session: Session) => {
    sessionStore.save(session)
    navigate(pathAfterAuth(takeReturnTo(), session), { replace: true })
  }

  const clearNotes = () => {
    setError(null)
    setUnverified(null)
    oauth.clearFailed()
    if (returned) navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }

  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    clearNotes()
    setPending(true)
    await withCleanup(async () => {
      try {
        const session = await authEmailLogin(email, password)
        const gate = await termsOutcome(session)
        if (gate === 'blocked') {
          setError(LOGIN_FAILED_COPY)
          return
        }
        if (gate === 'pending') {
          setConsent(session)
          return
        }
        leave(session)
      } catch (caught) {
        if (caught instanceof ApiError && caught.code === 'EMAIL_NOT_VERIFIED') setUnverified(email)
        else setError(caught instanceof ApiError && caught.status === 401 ? BAD_CREDENTIALS_COPY : caught instanceof ApiError && caught.status === 0 ? LOGIN_UNREACHABLE_COPY : LOGIN_FAILED_COPY)
      }
    }, () => setPending(false))
  }

  useEffect(() => {
    if (hadFailed.current && !failed) heading.current?.focus()
    hadFailed.current = Boolean(failed)
  }, [failed])

  if (consent) return <PhoneConsent session={consent} onDone={leave} />

  if (phone) {
    return (
      <PhoneFlow
        backLabel={OTHER_METHOD}
        onBack={() => setPhone(false)}
        onProvider={(provider) => void oauth.start(provider, 'PERSONAL')}
        onDone={leave}
      />
    )
  }

  const busy = pending || oauth.pending
  const failTitle = failed ? `${PROVIDER_NAME[failed]}${SOCIAL_FAIL_TAIL}` : ''
  const failDialog = failed ? (
    <Dialog label={failTitle} onClose={clearNotes} className="confirm">
      <div className="confirm-copy">
        <h2 className="h3">{failTitle}</h2>
        <p className="b2 t3">{(location.state as LoginState)?.detail ?? SOCIAL_FAIL_DETAIL}</p>
      </div>
      <div className="sheet-actions">
        <button type="button" className="btn pri" onClick={clearNotes}>
          {SOCIAL_FAIL_CONFIRM}
        </button>
      </div>
    </Dialog>
  ) : null
  const alert = unverified ? (
    <AuthAlert
      tone="orange"
      title={UNVERIFIED_TITLE}
      detail={
        <>
          <b>{unverified}</b>
          {UNVERIFIED_TAIL}
        </>
      }
      action={
        <Link className="auth-btn line sm" to={`/signup?accountType=EMPLOYER&email=${encodeURIComponent(unverified)}`}>
          {VERIFY_MAIL_RESEND}
        </Link>
      }
    />
  ) : null

  return (
    <main className="auth-card">
      <header className="auth-lead">
        <h1 ref={heading} tabIndex={-1}>{employer ? LOGIN_EMPLOYER_TITLE : LOGIN_PERSONAL_TITLE}</h1>
        <p>{employer ? LOGIN_EMPLOYER_LEAD : LOGIN_PERSONAL_LEAD}</p>
      </header>
      <AccountTypeControl
        value={accountType}
        onChange={(next) => {
          clearNotes()
          setAccountType(next)
        }}
      />
      {leftUnsure || (sessionStore.expired() && !(employer && sessionStore.expiredType() === 'PERSONAL')) ? (
        <p className="auth-aside" role="status">
          {leftUnsure ? LEFT_UNSURE_NOTE : SESSION_ENDED_NOTE}
        </p>
      ) : null}
      {alert}
      {failDialog}
      {employer ? (
        <>
          <div className="auth-providers">
            <AuthProviderButton provider="google" disabled={busy} onClick={() => void oauth.start('google', 'EMPLOYER')}>
              <GoogleMark />
              {GOOGLE_CONTINUE}
            </AuthProviderButton>
          </div>
          <div className="auth-or">
            <span className="auth-rule" />
            {EMAIL_OR}
            <span className="auth-rule" />
          </div>
          <form className="auth-stack" onSubmit={(event) => void submitLogin(event)}>
            <div className="auth-fields">
              <span className="auth-control">
                <input
                  type="email"
                  value={email}
                  autoComplete="email"
                  placeholder={EMPLOYER_EMAIL_LABEL}
                  aria-label={EMPLOYER_EMAIL_LABEL}
                  required
                  onChange={(event) => setEmail(event.target.value)}
                />
              </span>
              <AuthPasswordField
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                placeholder={PASSWORD_LABEL}
                error={error}
              />
            </div>
            <button type="submit" aria-busy={pending} className="auth-btn pri" disabled={busy}>
              {LOGIN_SUBMIT_COPY}
            </button>
          </form>
          <p className="auth-switch">
            <Link to="/signup?accountType=EMPLOYER">{SIGNUP_LINK_COPY}</Link>
            <span aria-hidden="true">·</span>
            <Link className={error === BAD_CREDENTIALS_COPY ? undefined : 'quiet'} to="/auth/reset">
              {FORGOT_COPY}
            </Link>
          </p>
          {alert || error ? null : <p className="auth-aside">{EMPLOYER_INVITE_NOTE}</p>}
        </>
      ) : (
        <>
          <div className="auth-providers">
            {loginProviders('PERSONAL').map((provider) =>
              provider === 'email' ? null : (
                <AuthProviderButton
                  key={provider}
                  provider={provider}
                  disabled={busy}
                  onClick={() => {
                    if (provider === 'phone') {
                      clearNotes()
                      setPhone(true)
                    } else void oauth.start(provider, 'PERSONAL')
                  }}
                />
              ),
            )}
          </div>
          {loginProviders('PERSONAL').includes('apple') ? null : <p className="auth-aside">{APPLE_APP_NOTE}</p>}
        </>
      )}
    </main>
  )
}

export default LoginPage
