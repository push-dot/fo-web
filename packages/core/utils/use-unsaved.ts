import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'

import { UNSAVED_PREFIX } from '../session/constants'
import { sessionStore } from '../session/session'
import { browserSessionStorage } from './storage'

export const LEAVE_STATE = { leave: true }

const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(browserSessionStorage()?.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

export const useUnsavedStash = <T,>(name: string) => {
  const [key] = useState(() => `${UNSAVED_PREFIX}${sessionStore.load()?.user.id}:${name}`)
  const [kept] = useState(() => read<T>(key))
  useEffect(() => browserSessionStorage()?.removeItem(key), [key])
  return { key, kept }
}

export const useUnsavedGuard = <T,>(key: string, value: T, dirty: boolean) => {
  const latest = useRef({ value, dirty })
  useEffect(() => {
    latest.current = { value, dirty }
  })
  useEffect(
    () => () => {
      if (latest.current.dirty && !sessionStore.load() && sessionStore.expired()) browserSessionStorage()?.setItem(key, JSON.stringify(latest.current.value))
    },
    [key],
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !nextLocation.state?.leave &&
      sessionStore.load() !== null &&
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  )
}
