import { useRef } from 'react'

export const useSingleFlight = <V,>(mutate: (value: V, options: { onSettled: () => void }) => void) => {
  const busy = useRef(false)
  return (value: V) => {
    if (busy.current) return
    busy.current = true
    mutate(value, {
      onSettled: () => {
        busy.current = false
      },
    })
  }
}
