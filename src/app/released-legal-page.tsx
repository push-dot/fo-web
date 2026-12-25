import { ApiError } from '@push/api-client'
import { useLegalStatus } from '@web/core/api/legal'
import Status from '@web/ui/status'
import { usePageMeta } from '@web/core/seo/use-page-meta'
import LegalPage from '../pages/legal/legal-page'
import type { LegalKind } from '../pages/legal/constants'
import NotFoundPage from '@web/pages/not-found/not-found-page'
import { ROUTE_HANDLE } from '@web/core/routes/constants'

const ReleasedLegalPage = ({ kind, version }: { kind: LegalKind; version: string }) => {
  const legal = useLegalStatus(true, true)
  const released = legal.data?.version === version
  const unread = !legal.data && legal.isError && !(legal.error instanceof ApiError && legal.error.status === 404)
  usePageMeta(legal.isPending || unread ? undefined : released ? ROUTE_HANDLE[kind].meta : ROUTE_HANDLE.notFound.meta)
  if (legal.isPending) return <main className="page legal" />
  if (unread) return <Status error what="약관" onRetry={() => void legal.refetch()} />
  return released ? <LegalPage kind={kind} version={version} /> : <NotFoundPage />
}

export default ReleasedLegalPage
