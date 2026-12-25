import type { BusinessInput } from '../api/schemas'
import { useState, type FormEvent } from 'react'

import { withCleanup } from '../../../shared/utils/with-cleanup'
import Icon from '../../../shared/ui/icon'
import { BNO_DIGITS, COMPANY_EXISTS_COPY, LABEL_BNM, LABEL_BNO, LABEL_PNM, LABEL_START, START_DT_DIGITS, VERIFY_MISMATCH, VERIFY_MISMATCH_DETAIL, VERIFY_NAME_HINT, VERIFY_PENDING, VERIFY_RETRY, VERIFY_STATUS_NOTE, VERIFY_SUBMIT } from '../constants'
import { digitsOf, formatBno, formatStartDt } from '../utils/verify-input'
import { verifyFailure } from '../utils/verify-failure'
import VerifyField from './verify-field'

const BusinessForm = ({ onVerify, autoFocus }: { onVerify: (input: BusinessInput) => Promise<void>; autoFocus?: boolean }) => {
  const [bNo, setBNo] = useState('')
  const [pNm, setPNm] = useState('')
  const [startDt, setStartDt] = useState('')
  const [bNm, setBNm] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bNoDigits = digitsOf(bNo)
  const startDigits = digitsOf(startDt)
  const ready =
    bNoDigits.length === BNO_DIGITS &&
    startDigits.length === START_DT_DIGITS &&
    pNm.trim().length > 0 &&
    bNm.trim().length > 0
  const mismatch = error === VERIFY_RETRY

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!ready || pending) return
    setError(null)
    setPending(true)
    await withCleanup(async () => {
      try {
        await onVerify({ bNo: bNoDigits, startDt: startDigits, pNm: pNm.trim(), bNm: bNm.trim() })
      } catch (caught) {
        setError(verifyFailure(caught))
      }
    }, () => setPending(false))
  }

  return (
    <>
      {mismatch ? (
        <div className="auth-alert" role="alert">
          <Icon name="warn" size={22} />
          <span className="auth-alert-copy">
            <strong>{VERIFY_MISMATCH}</strong>
            <p>{`${VERIFY_MISMATCH_DETAIL} ${VERIFY_RETRY}`}</p>
          </span>
        </div>
      ) : null}
      {error && !mismatch ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      <form className="auth-stack" onSubmit={(event) => void submit(event)}>
        <VerifyField autoFocus={autoFocus} label={LABEL_BNM} hint={VERIFY_NAME_HINT} value={bNm} onChange={setBNm} />
        <VerifyField
          label={LABEL_BNO}
          value={formatBno(bNo)}
          inputMode="numeric"
          autoComplete="off"
          invalid={error === COMPANY_EXISTS_COPY}
          onChange={setBNo}
        />
        <VerifyField label={LABEL_PNM} value={pNm} autoComplete="name" invalid={mismatch} onChange={setPNm} />
        <VerifyField
          label={LABEL_START}
          value={formatStartDt(startDt)}
          inputMode="numeric"
          autoComplete="off"
          invalid={mismatch}
          onChange={setStartDt}
        />
        <p className="auth-status-note">
          <Icon name="shield" size={16} />
          <span>{VERIFY_STATUS_NOTE}</span>
        </p>
        <button type="submit" className={ready ? 'auth-btn pri' : 'auth-btn pri dis'} disabled={!ready || pending}>
          {pending ? (
            <>
              <span className="auth-spin" aria-hidden="true" />
              {VERIFY_PENDING}
            </>
          ) : (
            VERIFY_SUBMIT
          )}
        </button>
      </form>
    </>
  )
}

export default BusinessForm
