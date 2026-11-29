import { Link } from 'react-router-dom'
import AuthResult from './auth-result'
import {
  VERIFY_EXPIRED_NEXT,
  VERIFY_EXPIRED_TITLE,
  VERIFY_EXPIRED_TO,
  VERIFY_EXPIRED_WHY,
  VERIFY_MAIL_OTHER,
  VERIFY_MAIL_RESEND,
} from '../constants'

export const SIGNUP = '/signup?accountType=EMPLOYER'

const VerifyExpired = ({ email }: { email: string }) => (
  <main className="auth-card">
    <AuthResult icon="clock" tone="grey" title={VERIFY_EXPIRED_TITLE}>
      {VERIFY_EXPIRED_WHY}
      <br />
      {VERIFY_EXPIRED_NEXT}
    </AuthResult>
    {email ? (
      <div className="auth-note-card tight">
        <span>{VERIFY_EXPIRED_TO}</span>
        <strong>{email}</strong>
      </div>
    ) : null}
    {email ? (
      <Link className="auth-btn pri" to={`${SIGNUP}&email=${encodeURIComponent(email)}`}>
        {VERIFY_MAIL_RESEND}
      </Link>
    ) : null}
    <Link className="auth-text" to={SIGNUP}>
      {VERIFY_MAIL_OTHER}
    </Link>
  </main>
)

export default VerifyExpired
