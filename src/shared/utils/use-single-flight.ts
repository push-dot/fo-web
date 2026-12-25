import { useRef } from 'react'

type Settled = { onSettled: () => void }

export const useSingleFlight = <V, O extends object = object>(mutate: (value: V, options: O & Settled) => void) => {
  const busy = useRef(false)
  return (value: V, options?: O) => {
    if (busy.current) return
    busy.current = true
    mutate(value, {
      ...(options as O),
      onSettled: () => {
        busy.current = false
      },
    })
  }
}
