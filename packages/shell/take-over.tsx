import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { createBrowserRouter } from 'react-router-dom'
import { FIRST_VIEW_DATA_ID, FIRST_VIEW_ID } from '@web/core/config/first-view'
import { queryClient } from './query-client'

export const firstView = () => document.getElementById(FIRST_VIEW_ID)

export const seedFirstData = () => {
  const text = document.getElementById(FIRST_VIEW_DATA_ID)?.textContent
  if (!text) return
  const seed = JSON.parse(text) as { id: string; pages?: { readAt?: number }[] }
  if (!seed.pages) return void queryClient.setQueryData(['posting', seed.id], seed)
  queryClient.setQueryData(['postings', ''], seed, { updatedAt: Math.min(Date.now(), seed.pages[0]?.readAt ?? Date.now()) })
}

export const routerReady = (router: ReturnType<typeof createBrowserRouter>) =>
  new Promise<void>((resolve) => {
    if (router.state.initialized) return resolve()
    const stop = router.subscribe((state) => {
      if (!state.initialized) return
      stop()
      resolve()
    })
  })

const searchField = (scope: ParentNode | null) => scope?.querySelector<HTMLInputElement>('[role=search] input') ?? null

const typedIn = (field: HTMLInputElement | null) =>
  field && (field.value || field === document.activeElement)
    ? { value: field.value, focused: field === document.activeElement, from: field.selectionStart, to: field.selectionEnd }
    : null

const putBack = (typed: NonNullable<ReturnType<typeof typedIn>>) => {
  const field = searchField(document.getElementById('root'))
  if (!field) return
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, typed.value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
  if (!typed.focused) return
  field.focus({ preventScroll: true })
  field.setSelectionRange(typed.from, typed.to)
}

const DropFirstView = () => {
  const [read] = useState(() => (firstView() ? window.scrollY : 0))
  const typed = useRef<ReturnType<typeof typedIn>>(null)
  useLayoutEffect(() => {
    const view = firstView()
    if (!view) return
    typed.current = typedIn(searchField(view))
    view.remove()
    if (read) window.scrollTo(0, read)
  }, [read])
  useEffect(() => {
    if (typed.current) putBack(typed.current)
  }, [])
  return null
}

export default DropFirstView
