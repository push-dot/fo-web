import type { Profile } from '@push/api-client'
import Icon from '../../../shared/ui/icon'
import { companyBadge } from '../utils/company-badge'

const VerifiedCompanyBadge = ({ profile }: { profile: Pick<Profile, 'verifiedCompany'> }) => {
  const label = companyBadge(profile)
  if (!label) return null
  return (
    <span className="badge grey verified">
      <Icon name="check" size={12} width={3} />
      {label}
    </span>
  )
}

export default VerifiedCompanyBadge
