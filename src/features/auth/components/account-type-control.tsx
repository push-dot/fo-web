import { currentSide, sideOrigin } from '../../../shared/config/side'
import type { AccountType } from '../utils/access'

const OPTIONS = [
  { type: 'PERSONAL', side: 'personal', label: '개인' },
  { type: 'EMPLOYER', side: 'company', label: '기업' },
] as const

const otherAddress = (side: 'personal' | 'company', type: AccountType) => {
  const url = new URL(window.location.href)
  url.searchParams.set('accountType', type)
  return `${sideOrigin(url, side)}${url.pathname}${url.search}`
}

const AccountTypeControl = ({
  value,
  onChange,
}: {
  value: AccountType
  onChange: (value: AccountType) => void
}) => {
  const here = currentSide()
  return (
    <div className="auth-seg" role="group" aria-label="계정 유형">
      {OPTIONS.map(({ type, side, label }) =>
        here && here !== side ? (
          <a key={type} href={otherAddress(side, type)}>
            {label}
          </a>
        ) : (
          <button key={type} type="button" aria-pressed={value === type} onClick={() => onChange(type)}>
            {label}
          </button>
        ),
      )}
    </div>
  )
}

export default AccountTypeControl
