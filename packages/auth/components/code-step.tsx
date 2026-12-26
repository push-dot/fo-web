import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { withCleanup } from '@web/core/utils/with-cleanup'
import { CODE_CHECK_FAILED, CODE_COOLDOWN_TAIL, CODE_SEND_LATER, CODE_SUBMIT } from './copy'
import { codeFailure, type CodeFailure } from '../utils/code-failure'
import { clockOf, codeDigits, sendCooldown } from '../utils/phone'
import AuthAlert from './auth-alert'

export type CodeCopy = {
  title: string
  leadTail: string
  placeholder: string
  resend: string
  change: string
  wrong: string
  expired: string
  limitTitle: (attempts: number) => string
  limitDetail: string
}

type CodeState = Exclude<CodeFailure, { kind: 'failed' }> | null

const CodeStep = ({
  target,
  copy,
  cooldownSeconds,
  onVerify,
  onResend,
  onChange,
}: {
  target: string
  copy: CodeCopy
  cooldownSeconds: number
  onVerify: (code: string) => Promise<void>
  onResend: () => Promise<number>
  onChange: () => void
}) => {
  const [code, setCode] = useState('')
  const [codeState, setCodeState] = useState<CodeState>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [resendAt, setResendAt] = useState(() => Date.now() + cooldownSeconds * 1000)
  const [now, setNow] = useState(() => Date.now())
  const input = useRef<HTMLInputElement>(null)
  const codeErrorId = useId()
  const errorId = useId()

  useEffect(() => input.current?.focus(), [resendAt])

  const waiting = resendAt - now
  useEffect(() => {
    if (waiting <= 0) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [waiting > 0])

  const resend = async () => {
    setError(null)
    setPending(true)
    await withCleanup(async () => {
      try {
        const seconds = await onResend()
        setResendAt(Date.now() + seconds * 1000)
        setNow(Date.now())
        setCode('')
        setCodeState(null)
      } catch (caught) {
        const wait = sendCooldown(caught)
        if (wait === null) {
          setError(CODE_SEND_LATER)
          return
        }
        setResendAt(Date.now() + wait * 1000)
        setNow(Date.now())
      }
    }, () => setPending(false))
  }

  const verify = async () => {
    setError(null)
    setPending(true)
    await withCleanup(async () => {
      try {
        await onVerify(code)
      } catch (caught) {
        const failure = codeFailure(caught)
        if (failure.kind === 'failed') {
          setError(CODE_CHECK_FAILED)
          return
        }
        if (failure.kind === 'limit') setCode('')
        setCodeState(failure)
      }
    }, () => setPending(false))
  }

  const again = codeState?.kind === 'expired' || codeState?.kind === 'limit'
  const held = again && waiting > 0
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || held) return
    if (again) void resend()
    else if (code.length === 6) void verify()
  }
  const codeError = codeState?.kind === 'wrong' ? copy.wrong : codeState?.kind === 'expired' ? copy.expired : null
  const describedBy = [codeError ? codeErrorId : '', error ? errorId : ''].filter(Boolean).join(' ')
  const controlClass = ['auth-control', codeError ? 'err' : '', codeState?.kind === 'limit' ? 'dim' : ''].filter(Boolean).join(' ')
  return (
    <main className="auth-card">
      <header className="auth-lead">
        <h1>{copy.title}</h1>
        <p>
          <b>{target}</b>
          {copy.leadTail}
        </p>
      </header>
      {codeState?.kind === 'limit' ? <AuthAlert title={copy.limitTitle(codeState.maxAttempts)} detail={copy.limitDetail} /> : null}
      <form className="auth-stack" onSubmit={submit}>
        <div className="auth-block">
          <span className={controlClass}>
            <input
              ref={input}
              className="auth-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              placeholder={copy.placeholder}
              aria-label={copy.placeholder}
              aria-invalid={codeError ? true : undefined}
              aria-describedby={describedBy || undefined}
              disabled={codeState?.kind === 'limit'}
              onChange={(event) => {
                setCode(codeDigits(event.target.value))
                if (codeState?.kind === 'wrong') setCodeState(null)
              }}
            />
          </span>
          {codeError ? (
            <span id={codeErrorId} className="auth-error" role="alert">
              {codeError}
            </span>
          ) : null}
          {error ? (
            <span id={errorId} className="auth-error" role="alert">
              {error}
            </span>
          ) : null}
          <div className="auth-code-row">
            {waiting > 0 ? (
              <span>{`${clockOf(waiting)}${CODE_COOLDOWN_TAIL}`}</span>
            ) : (
              <button type="button" className="auth-link" disabled={pending} onClick={() => void resend()}>
                {copy.resend}
              </button>
            )}
            <button type="button" className="auth-link" onClick={onChange}>
              {copy.change}
            </button>
          </div>
        </div>
        <button type="submit" aria-busy={pending} className={(again && !held) || (!again && code.length === 6) ? 'auth-btn pri' : 'auth-btn pri dis'} disabled={pending || held}>
          {again ? copy.resend : CODE_SUBMIT}
        </button>
      </form>
    </main>
  )
}

export default CodeStep
