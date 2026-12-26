import { AuthCheck, TERM_VIEW, TERMS_PRIVACY_POLICY } from '@web/auth'
import { hostHref } from '@web/core/config/hosts'
import { NAME_LABEL, TERMS_COLLECTION_LINK, TERMS_LABEL, TERMS_REQUIRED, TERMS_SERVICE_LINK } from './constants'

export const NameField = ({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string | null }) => (
  <label className="auth-block">
    <span className="auth-label">{NAME_LABEL}</span>
    <span className={error ? 'auth-control err' : 'auth-control'}>
      <input
        maxLength={80}
        value={value}
        autoComplete="name"
        required
        pattern=".*\S.*"
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
    {error ? (
      <span className="auth-error" role="alert">
        {error}
      </span>
    ) : null}
  </label>
)

export const TermsConsent = ({ checked, onChange, version, notice }: { checked: boolean; onChange: (checked: boolean) => void; version: string; notice?: string }) => (
  <div className="auth-consents">
    <AuthCheck checked={checked} onChange={onChange}>
      <span>
        <span className="auth-check-title">
          {TERMS_LABEL}
          <span className="auth-req">{TERMS_REQUIRED}</span>
        </span>
        {notice ? <span className="auth-hint">{notice}</span> : null}
      </span>
    </AuthCheck>
    <span className="auth-legal-links">
      <a href={`/terms/${version}`} target="_blank" rel="noreferrer">
        {TERMS_SERVICE_LINK}
      </a>
      <a href={hostHref(`${TERM_VIEW.privacy}/${version}`)} target="_blank" rel="noreferrer">
        {TERMS_COLLECTION_LINK}
      </a>
      <a href={`/privacy/${version}`} target="_blank" rel="noreferrer">
        {TERMS_PRIVACY_POLICY}
      </a>
    </span>
  </div>
)
