import { SECOND_TAP_MS, SECOND_TAP_SLOP } from './constants'

let tap = { x: 0, y: 0, at: -SECOND_TAP_MS }

if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      if (event.detail > 0) tap = { x: event.clientX, y: event.clientY, at: event.timeStamp }
    },
    true,
  )
}

export const swallowSecondTap = () => {
  const { x, y, at } = tap
  const left = at + SECOND_TAP_MS - performance.now()
  if (left <= 0) return
  const stop = () => window.removeEventListener('click', swallow, true)
  const swallow = (event: MouseEvent) => {
    if (event.detail === 0) return
    if (Math.hypot(event.clientX - x, event.clientY - y) > SECOND_TAP_SLOP) return stop()
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  window.addEventListener('click', swallow, true)
  window.setTimeout(stop, left)
}
