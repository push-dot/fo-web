import type { Profile } from '@push/api-client'
import Icon from '../../../shared/ui/icon'
import { VERIFIED_COMPANY } from '../constants'

const VerifiedCompanyBadge = ({ profile }: { profile: Pick<Profile, 'verifiedCompany'> }) => {
  const company = profile.verifiedCompany
  if (!company) return null
  return (
    <span className="badge verified">
      <Icon name="check" size={12} width={3} />
      {company.name}
      <span className="sr-only"> {VERIFIED_COMPANY}</span>
    </span>
  )
}

export default VerifiedCompanyBadge
