import { useNearEnd } from '../utils/use-near-end'
import ErrorState from './error-state'

type NearEndProps = { hasMore: boolean; loaded: number; failed: boolean; errorTitle: string; onMore: () => void }

const NearEnd = ({ hasMore, loaded, failed, errorTitle, onMore }: NearEndProps) => {
  const ref = useNearEnd(onMore, hasMore, loaded)
  if (failed) return <ErrorState title={errorTitle} onRetry={onMore} />
  return hasMore ? <div ref={ref} aria-hidden="true" /> : null
}

export default NearEnd
