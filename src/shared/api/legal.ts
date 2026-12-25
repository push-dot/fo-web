import type { LegalStatus } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { useQuery } from '@tanstack/react-query'
import { LEGAL_PAGE_VERSIONS } from './legal-versions'
import { legalStatus } from './operations'

export { LEGAL_PAGE_VERSIONS, LEGAL_VERSION_11, LEGAL_VERSION_14 } from './legal-versions'

const LEGAL_STATUS_TIMEOUT_MS = 3000

const withinDeadline = <T,>(request: Promise<T>) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('legal status timed out')), LEGAL_STATUS_TIMEOUT_MS)
  })
  return Promise.race([request, deadline]).finally(() => {
    if (timer !== undefined) clearTimeout(timer)
  })
}

export const useLegalStatus = (enabled = true) =>
  useQuery({
    queryKey: ['legal'],
    queryFn: () => withinDeadline(legalStatus()),
    enabled,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

export const shownVersion = (status: LegalStatus | undefined) =>
  LEGAL_PAGE_VERSIONS.find((version) => version === status?.version) ?? LEGAL_VERSION