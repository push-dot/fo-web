import { isWebView } from '../utils/bridge'
import LoadFail from './load-fail'
import Skeleton from './skeleton'

const Status = ({ error, what }: { error: boolean; what: string }) => {
  if (error && !isWebView()) return <LoadFail />
  if (error) return <main className="status b2 t3">{`${what}를 불러오지 못했어요`}</main>
  return (
    <main className="page status-load" aria-busy="true">
      <Skeleton rows={6} />
    </main>
  )
}

export default Status
