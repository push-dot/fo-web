import { useEffect, useRef, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { useRouteMeta } from '../shared/seo/use-page-meta'
import { isWebView } from '../shared/utils/bridge'
import { CONTENT_ID } from './constants'

/** Moves the focus to the new page and has its title read after an in-app move. */
const useRouteFocus = (owned: boolean) => {
  const { pathname } = useLocation()
  const shown = useRef(pathname)
  const before = useRef('')
  const [said, setSaid] = useState('')
  useEffect(() => {
    const moved = shown.current !== pathname
    shown.current = pathname
    if (isWebView()) return
    const say = () => setSaid(document.title)
    const watch = new MutationObserver(say)
    if (moved) {
      const content = document.getElementById(CONTENT_ID)
      if (content && !content.contains(document.activeElement)) content.focus({ preventScroll: true })
      // A page that sets its own title may do so only after its data arrives.
      if (owned || document.title !== before.current) say()
      watch.observe(document.head, { subtree: true, childList: true, characterData: true })
    }
    return () => {
      watch.disconnect()
      before.current = document.title
    }
  }, [pathname, owned])
  return said
}

const ScrollRoot = () => {
  const said = useRouteFocus(useRouteMeta())
  return (
    <>
      <ScrollRestoration />
      <Outlet />
      <p className="sr-only" role="status">{said}</p>
    </>
  )
}

export default ScrollRoot
