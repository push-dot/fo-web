import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { NARROW, useMedia } from '@web/core/utils/use-media'
import { useEscape } from './dialog'
import { FOCUSABLE, menuStep, rememberOpener, returnFocus, trapTab } from './focus'
import { swallowSecondTap } from './second-tap'

let pressed: HTMLElement | null = null

if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      pressed = event.target instanceof Element ? event.target.closest<HTMLElement>('button,a[href]') : null
    },
    true,
  )
}

const pressedOrFocused = () => {
  const active = document.activeElement
  if (pressed?.isConnected && active?.contains(pressed)) return pressed
  return active instanceof HTMLElement ? active : null
}

const GAP = 8

const TAB_BAR = 64

const TAB_BAR_MAX = 1024

export const opensUp = (pop: { top: number; bottom: number }, host: { top: number }, viewport: number, windowWidth = Number.POSITIVE_INFINITY) => {
  const reserved = windowWidth <= TAB_BAR_MAX ? TAB_BAR : 0
  return pop.bottom > viewport - reserved - GAP && host.top - (pop.bottom - pop.top) - GAP >= 0
}

type PopoverProps = { label: string; onClose: () => void; className?: string; style?: CSSProperties; children: ReactNode }

const Popover = ({ label, onClose, className, style, children }: PopoverProps) => {
  const narrow = useMedia(NARROW)
  const tabbed = useMedia('(max-width: 1024px)')
  const ref = useRef<HTMLDivElement>(null)
  const [opener] = useState(pressedOrFocused)
  const [up, setUp] = useState(false)
  useEscape(onClose)
  useLayoutEffect(() => {
    const pop = ref.current
    if (pop && opener) rememberOpener(pop, opener)
    return () => returnFocus(opener, pop)
  }, [narrow, opener])
  useLayoutEffect(() => () => swallowSecondTap(), [])
  useEffect(() => {
    const pop = ref.current
    if (!pop || pop.contains(document.activeElement)) return
    const first = opener?.matches(':focus-visible') ? pop.querySelector<HTMLElement>(FOCUSABLE) : null
    ;(first ?? pop).focus({ preventScroll: true })
  }, [narrow, opener])
  useLayoutEffect(() => {
    const host = ref.current?.parentElement
    if (narrow || !ref.current || !host) return
    setUp(opensUp(ref.current.getBoundingClientRect(), host.getBoundingClientRect(), window.innerHeight, window.innerWidth))
  }, [narrow, tabbed])
  useEffect(() => {
    if (narrow) return
    const onDown = (event: PointerEvent) => {
      const host = ref.current?.parentElement
      if (host && !host.contains(event.target as Node)) onClose()
    }
    const onFocusIn = (event: FocusEvent) => {
      const host = ref.current?.parentElement
      if (host && !host.contains(event.target as Node)) onClose()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [narrow, onClose])
  const onRadioKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const radios = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
    const next = menuStep(radios.length, radios.indexOf(document.activeElement as HTMLElement), event.key)
    if (next === null) return
    event.preventDefault()
    radios[next]?.focus()
  }
  if (narrow) {
    return createPortal(
      <div className="msheet-scrim" role="presentation" onClick={onClose}>
        <div
          ref={ref}
          className={['msheet', className ?? ''].filter(Boolean).join(' ')}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          onClick={(event) => event.stopPropagation()}
          tabIndex={-1}
          onKeyDown={(event) => {
            if (ref.current) trapTab(ref.current, event)
            onRadioKey(event)
          }}
        >
          {children}
        </div>
      </div>,
      document.querySelector('.browser') ?? document.body,
    )
  }
  return (
    <div ref={ref} className={['pop', up ? 'pop-up' : '', className ?? ''].filter(Boolean).join(' ')} role="dialog" aria-label={label} style={style} tabIndex={-1} onKeyDown={onRadioKey}>
      {children}
    </div>
  )
}

export default Popover
