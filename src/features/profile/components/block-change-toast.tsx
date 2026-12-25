import { useEffect, useRef } from 'react'

import Toast, { useToast } from '../../../shared/ui/toast'
import { BLOCK_COPY } from '../../settings'

const BlockChangeToast = ({ blocked }: { blocked: boolean }) => {
  const { message, tone, show } = useToast()
  const was = useRef(blocked)
  useEffect(() => {
    if (was.current === blocked) return
    was.current = blocked
    show(blocked ? BLOCK_COPY.done : BLOCK_COPY.unblocked)
  }, [blocked, show])
  return <Toast message={message} tone={tone} />
}

export default BlockChangeToast
