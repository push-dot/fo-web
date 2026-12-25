import { useQuery } from '@tanstack/react-query'
import { LEGAL_STATUS_ID, type ReleaseStatus } from './legal-versions'
import { legalStatus } from './operations'

export { LEGAL_PAGE_VERSIONS, LEGAL_VERSION_11, LEGAL_VERSION_14, shownVersion } from './legal-versions'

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

const isReleaseStatus = (value: unknown): value is ReleaseStatus => {
  const status = value as Partial<ReleaseStatus> | null
  return (
    typeof status?.version === 'string' &&
    typeof status.effectiveOn === 'string' &&
    !Number.isNaN(Date.parse(status.effectiveOn)) &&
    (status.previous === null || typeof status.previous?.version === 'string')
  )
}

const servedStatus = (): ReleaseStatus | undefined => {
  const text = typeof document === 'undefined' ? null : document.getElementById(LEGAL_STATUS_ID)?.textContent
  if (!text) return undefined
  try {
    const value: unknown = JSON.parse(text)
    return isReleaseStatus(value) ? value : undefined
  } catch {
    return undefined
  }
}

export const useLegalStatus = (enabled = true, reloadFailedOnReconnect = false) =>
  useQuery({
    queryKey: ['legal'],
    queryFn: (): Promise<ReleaseStatus> => withinDeadline(legalStatus()),
    initialData: servedStatus,
    initialDataUpdatedAt: 0,
    enabled,
    retry: false,
    staleTime: (query) => (query.state.dataUpdatedAt ? Infinity : 0),
    refetchOnWindowFocus: false,
    refetchOnReconnect: (query) => reloadFailedOnReconnect && query.state.status === 'error',
  })
