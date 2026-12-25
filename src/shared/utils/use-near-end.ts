import { useEffect, useRef } from 'react'

import { NEAR_END_MARGIN } from '../ui/constants'

export const useNearEnd = (load: () => void, hasMore: boolean, loaded: number) => {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(load)
  useEffect(() => {
    latest.current = load
  })
  useEffect(() => {
    const node = ref.current
    if (!node || !hasMore) return
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && latest.current(), { rootMargin: NEAR_END_MARGIN })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, loaded])
  return ref
}
