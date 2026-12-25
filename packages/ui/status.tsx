import { isWebView } from '@web/core/utils/bridge'
import LoadFail from './load-fail'
import Skeleton from './skeleton'

const Status = ({ error, what, onRetry }: { error: boolean; what: string; onRetry?: () => void }) => {
  if (error && !isWebView()) return <LoadFail onRetry={onRetry} />
  if (error) return <main className="status b2 t3">{`${what}를 불러오지 못했어요`}</main>
  return (
    <main className="page status-load" aria-busy="true">
      <Skeleton rows={6} />
    </main>
  )
}

export default Status
