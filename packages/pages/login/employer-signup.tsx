import type { BusinessInput } from '@push/api-client'
import { ApiError, AccountTypeControl, CodeStep, RepresentativePhone, authEmailSignup, authEmailSignupBusiness, authEmailSignupCode, authEmailSignupPhone, authEmailSignupPhoneSend, sendCooldown, signupRestart, toE164, keepSignup, readSignupKept, MAIL_CODE_TTL_MS, SIGNUP_TOKEN_TTL_MS, type CodeCopy } from '@web/auth'
import { CODE_CHANGE, CODE_EXPIRED, CODE_LIMIT_DETAIL, CODE_PLACEHOLDER, CODE_RESEND, CODE_TITLE, CODE_WRONG, CODE_LEAD_TAIL, MAIL_CODE_CHANGE, MAIL_CODE_EXPIRED, MAIL_CODE_LEAD_TAIL, MAIL_CODE_LIMIT_DETAIL, MAIL_CODE_PLACEHOLDER, MAIL_CODE_RESEND, MAIL_CODE_TITLE, MAIL_CODE_WRONG, SIGNUP_RESTART, codeLimitTitle, mailCodeLimitTitle } from '@web/auth'
import { EMAIL_TAKEN_EMPLOYER_COPY, EMAIL_TAKEN_PERSONAL_COPY } from '@web/auth'
import { emailSignupInput, emailTakenCopy } from '@web/auth'
import { BusinessForm } from '@web/features/company'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { shownVersion, useLegalStatus } from '@web/core/api/legal'
import { isFreeMail } from '@web/core/utils/free-mail'
import { unanswered } from '@web/core/utils/server-reason'
import { withCleanup } from '@web/core/utils/with-cleanup'
import Icon from '@web/ui/icon'
import { NameField, TermsConsent } from './signup-fields'
import { useStepHistory } from './use-step-history'
import { EMAIL_LABEL, FREE_MAIL_SIGNUP_COPY, MAIL_WITH_DOMAIN, SIGNUP_BAD_MAIL_COPY, LOGIN_SUBMIT_COPY, SIGNUP_BUSINESS_LEAD, SIGNUP_BUSINESS_TITLE, SIGNUP_EMPLOYER_TITLE, SIGNUP_HAS_ACCOUNT, SIGNUP_LEAD, SIGNUP_MAIL_FAILED_COPY, SIGNUP_MAIL_UNKNOWN_COPY, SIGNUP_PHONE_NOTICE, SIGNUP_SENDING_COPY, SIGNUP_SUBMIT_COPY } from './constants'

const PHONE_WAIT_MAX_SEC = 600

type Step = 'form' | 'mail' | 'business' | 'phone' | 'phoneCode'

const MAIL_COPY: CodeCopy = {
  title: MAIL_CODE_TITLE,
  leadTail: MAIL_CODE_LEAD_TAIL,
  placeholder: MAIL_CODE_PLACEHOLDER,
  resend: MAIL_CODE_RESEND,
  change: MAIL_CODE_CHANGE,
  wrong: MAIL_CODE_WRONG,
  expired: MAIL_CODE_EXPIRED,
  limitTitle: mailCodeLimitTitle,
  limitDetail: MAIL_CODE_LIMIT_DETAIL,
}

const PHONE_COPY: CodeCopy = {
  title: CODE_TITLE,
  leadTail: CODE_LEAD_TAIL,
  placeholder: CODE_PLACEHOLDER,
  resend: CODE_RESEND,
  change: CODE_CHANGE,
  wrong: CODE_WRONG,
  expired: CODE_EXPIRED,
  limitTitle: codeLimitTitle,
  limitDetail: CODE_LIMIT_DETAIL,
}

const EmployerSignup = ({
  initialEmail,
  onPersonal,
}: {
  initialEmail: string
  onPersonal: () => void
}) => {
  const navigate = useNavigate()
  const id = useId()
  const emailLabelId = `${id}label`
  const emailErrorId = `${id}error`
  const [kept] = useState(() => {
    const found = readSignupKept()
    return found && (!initialEmail || found.email === initialEmail) ? found : null
  })
  const [displayName, setDisplayName] = useState(kept?.displayName ?? '')
  const [email, setEmail] = useState(kept?.email ?? initialEmail)
  const [terms, setTerms] = useState(Boolean(kept))
  const [error, setError] = useState<string | null>(null)
  const [taken, setTaken] = useState(false)
  const [pending, setPending] = useState(false)
  const [cooldown, setCooldown] = useState(() => Math.max(0, Math.ceil(((kept?.resendAt ?? 0) - Date.now()) / 1000)))
  const [token, setToken] = useState(kept?.token ?? '')
  const [phone, setPhone] = useState(kept?.phone ?? '')
  const business = useRef<BusinessInput | undefined>(kept?.business)
  const tokenEnds = useRef(kept?.token ? kept.expiresAt : '')
  const [step, goStep] = useStepHistory<Step>(kept?.step ?? 'form', (next) => (next === 'mail' || next === 'form' || token ? next : 'form'), 'form')
  const version = shownVersion(useLegalStatus().data)
  const emailTaken = error === EMAIL_TAKEN_PERSONAL_COPY || error === EMAIL_TAKEN_EMPLOYER_COPY
  const freeMail = error === FREE_MAIL_SIGNUP_COPY
  const emailError = emailTaken || freeMail || error === SIGNUP_BAD_MAIL_COPY
  const blocked = !terms || taken
  const input = emailSignupInput({ email, accountType: 'EMPLOYER', displayName, terms, termsVersion: version })

  const keepMail = (wait: number, expiresAt = new Date(Date.now() + MAIL_CODE_TTL_MS).toISOString()) =>
    keepSignup({ step: 'mail', displayName, email: input?.email ?? email, expiresAt, resendAt: Date.now() + wait * 1000 })

  const keepStep = (step: 'business' | 'phone' | 'phoneCode', held: string, wait = 0, texted?: string) =>
    keepSignup({ step, displayName, email: input?.email ?? email, token: held, phone: texted, business: business.current, expiresAt: tokenEnds.current, resendAt: Date.now() + wait * 1000 })

  const keepTyped = (typed: BusinessInput) => {
    business.current = typed
    const now = readSignupKept()
    if (now?.token) keepSignup({ ...now, business: typed })
  }

  const restart = (copy: string) => {
    keepSignup(null)
    setToken('')
    setError(copy)
    goStep('form', true)
  }

  const showTaken = (accountType: unknown) => {
    keepSignup(null)
    setTaken(true)
    setError(emailTakenCopy(accountType))
    goStep('form', true)
  }

  const sendMail = async () => {
    if (!input) return 0
    const sent = await authEmailSignup(input)
    keepMail(sent.cooldownSeconds, sent.expiresAt)
    return sent.cooldownSeconds
  }

  const send = async () => {
    if (!input) return
    if (!MAIL_WITH_DOMAIN.test(input.email.trim())) {
      setError(SIGNUP_BAD_MAIL_COPY)
      return
    }
    if (isFreeMail(input.email)) {
      setError(FREE_MAIL_SIGNUP_COPY)
      return
    }
    setError(null)
    setPending(true)
    await withCleanup(async () => {
      try {
        setCooldown(await sendMail())
        goStep('mail')
      } catch (caught) {
        const wait = sendCooldown(caught)
        if (wait !== null) {
          keepMail(wait)
          setCooldown(wait)
          goStep('mail')
          return
        }
        if (caught instanceof ApiError && caught.code === 'EMAIL_TAKEN') {
          showTaken(caught.details?.accountType)
          return
        }
        if (caught instanceof ApiError && caught.code === 'FREE_MAIL_DOMAIN') {
          setError(FREE_MAIL_SIGNUP_COPY)
          return
        }
        const badMail = caught instanceof ApiError && caught.details?.field === 'email'
        setError(badMail ? SIGNUP_BAD_MAIL_COPY : unanswered(caught) ? SIGNUP_MAIL_UNKNOWN_COPY : SIGNUP_MAIL_FAILED_COPY)
      }
    }, () => setPending(false))
  }

  const checkMail = async (code: string) => {
    try {
      const checked = await authEmailSignupCode(input?.email ?? email, code)
      tokenEnds.current = new Date(Date.now() + SIGNUP_TOKEN_TTL_MS).toISOString()
      keepStep('business', checked.token)
      setToken(checked.token)
      goStep('business', true)
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === 'EMAIL_TAKEN') return showTaken(caught.details?.accountType)
      throw caught
    }
  }

  const verifyBusiness = async (business: BusinessInput) => {
    try {
      await authEmailSignupBusiness(token, business)
      keepStep('phone', token)
      goStep('phone')
    } catch (caught) {
      if (signupRestart(caught)) return restart(SIGNUP_RESTART)
      throw caught
    }
  }

  const sendPhone = async (typed: string) => {
    try {
      const sent = await authEmailSignupPhoneSend(token, toE164(typed))
      keepStep('phoneCode', token, sent.cooldownSeconds, typed)
      setCooldown(sent.cooldownSeconds)
      setPhone(typed)
      goStep('phoneCode')
    } catch (caught) {
      if (signupRestart(caught)) return restart(SIGNUP_RESTART)
      const wait = sendCooldown(caught)
      if (wait === null || wait > PHONE_WAIT_MAX_SEC) throw caught
      keepStep('phoneCode', token, wait, typed)
      setCooldown(wait)
      setPhone(typed)
      goStep('phoneCode')
    }
  }

  const resendPhone = async () => {
    const sent = await authEmailSignupPhoneSend(token, toE164(phone))
    keepStep('phoneCode', token, sent.cooldownSeconds, phone)
    return sent.cooldownSeconds
  }

  const checkPhone = async (code: string) => {
    try {
      await authEmailSignupPhone(token, toE164(phone), code)
      keepSignup(null)
      navigate('/auth/verify', { state: { token } })
    } catch (caught) {
      if (signupRestart(caught)) return restart(SIGNUP_RESTART)
      throw caught
    }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await send()
  }

  if (step === 'mail') {
    return (
      <CodeStep
        key="mail"
        target={input?.email ?? email}
        copy={MAIL_COPY}
        cooldownSeconds={cooldown}
        onVerify={checkMail}
        onResend={sendMail}
        onChange={() => {
          keepSignup(null)
          goStep('form', true)
          setError(null)
          setTaken(false)
        }}
      />
    )
  }
  if (step === 'business') {
    return (
      <main className="auth-card wide">
        <header className="auth-lead">
          <h1>{SIGNUP_BUSINESS_TITLE}</h1>
          <p>{SIGNUP_BUSINESS_LEAD}</p>
        </header>
        <BusinessForm autoFocus initial={business.current} onType={keepTyped} onVerify={verifyBusiness} />
      </main>
    )
  }
  if (step === 'phone') return <RepresentativePhone initial={phone} onType={setPhone} onSend={sendPhone} />
  if (step === 'phoneCode') {
    return (
      <CodeStep
        key="phone"
        target={phone}
        copy={PHONE_COPY}
        cooldownSeconds={cooldown}
        onVerify={checkPhone}
        onResend={resendPhone}
        onChange={() => {
          keepStep('phone', token)
          goStep('phone', true)
        }}
      />
    )
  }

  return (
    <main className="auth-card">
      <header className="auth-lead">
        <h1>{SIGNUP_EMPLOYER_TITLE}</h1>
        <p>{SIGNUP_LEAD}</p>
      </header>
      <AccountTypeControl
        value="EMPLOYER"
        onChange={(next) => next === 'PERSONAL' && onPersonal()}
      />
      <form className="auth-stack" onSubmit={(event) => void submit(event)}>
        <NameField value={displayName} onChange={setDisplayName} />
        <label className="auth-block">
          <span id={emailLabelId} className="auth-label">{EMAIL_LABEL}</span>
          <span className={emailError ? 'auth-control err' : 'auth-control'}>
            <input
              type="email"
              value={email}
              readOnly={pending}
              autoComplete="email"
              required
              aria-labelledby={emailLabelId}
              aria-describedby={emailError ? emailErrorId : undefined}
              aria-invalid={emailError ? true : undefined}
              onChange={(event) => {
                setEmail(event.target.value)
                if (emailError) {
                  setTaken(false)
                  setError(null)
                }
              }}
            />
            {emailError ? <Icon name="warn" size={20} className="auth-warn" /> : null}
          </span>
          {emailError ? (
            <span id={emailErrorId} className="auth-error" role="alert">
              {error}
            </span>
          ) : null}
        </label>
        <TermsConsent checked={terms} onChange={setTerms} version={version} notice={SIGNUP_PHONE_NOTICE} />
        {error && !emailError ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit" aria-busy={pending}
          className={blocked ? 'auth-btn pri dis' : 'auth-btn pri'}
          disabled={blocked || pending}
        >
          {pending ? SIGNUP_SENDING_COPY : SIGNUP_SUBMIT_COPY}
        </button>
      </form>
      <p className="auth-foot">
        {SIGNUP_HAS_ACCOUNT} <Link to="/login?accountType=EMPLOYER">{LOGIN_SUBMIT_COPY}</Link>
      </p>
    </main>
  )
}

export default EmployerSignup
