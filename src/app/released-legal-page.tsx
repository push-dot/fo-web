import { useLegalStatus } from '../shared/api/legal'
import { usePageMeta } from '../shared/seo/use-page-meta'
import LegalPage from '../pages/legal/legal-page'
import type { LegalKind } from '../pages/legal/constants'
import NotFoundPage from '../pages/not-found/not-found-page'
import { ROUTE_HANDLE } from './constants'

const ReleasedLegalPage = ({ kind, version }: { kind: LegalKind; version: string }) => {
  const legal = useLegalStatus()
  const released = legal.data?.version === version
  usePageMeta(legal.isPending ? undefined : released ? ROUTE_HANDLE[kind].meta : ROUTE_HANDLE.notFound.meta)
  if (legal.isPending) return <main className="page legal" />
  return released ? <LegalPage kind={kind} version={version} /> : <NotFoundPage />
}

export default ReleasedLegalPage
