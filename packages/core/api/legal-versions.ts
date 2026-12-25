import type { LegalStatus } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'

export const LEGAL_VERSION_11 = '1.1'

export const LEGAL_VERSION_14 = '1.4'

export const LEGAL_STATUS_ID = 'push-legal-status'

export type ReleaseStatus = Pick<LegalStatus, 'version' | 'effectiveOn'> & { previous: { version: string } | null }

export const LEGAL_PAGE_VERSIONS = [LEGAL_VERSION, LEGAL_VERSION_14] as const

export const shownVersion = (status: Pick<LegalStatus, 'version'> | undefined) =>
  LEGAL_PAGE_VERSIONS.find((version) => version === status?.version) ?? LEGAL_VERSION
