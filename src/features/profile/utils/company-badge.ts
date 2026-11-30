import type { Profile } from '@push/api-client'
import { VERIFIED_COMPANY } from '../constants'

export const companyBadge = (p: Pick<Profile, 'verifiedCompany'>) =>
  p.verifiedCompany ? `${p.verifiedCompany.name} ${VERIFIED_COMPANY}` : null
