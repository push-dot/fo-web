import { useEffect } from 'react'
import { useLocation, useMatches } from 'react-router-dom'
import { applyPageMeta, type PageMeta } from './page-meta'

export type RouteMeta = Pick<PageMeta, 'title' | 'description' | 'noindex'>

const routeMeta = (handle: unknown): RouteMeta =>
  handle && typeof handle === 'object' && 'meta' in handle ? ((handle as { meta: RouteMeta }).meta ?? {}) : {}

export const usePageMeta = (meta: PageMeta | undefined) => {
  const { pathname } = useLocation()
  const { title, description, noindex, jsonLd } = meta ?? {}
  const active = meta !== undefined
  useEffect(() => {
    if (active) applyPageMeta(document, { title, description, noindex, jsonLd, path: pathname })
  }, [active, title, description, noindex, jsonLd, pathname])
}

export const useRouteMeta = () => {
  const matches = useMatches()
  const merged = matches.reduce<RouteMeta>((all, match) => ({ ...all, ...routeMeta(match.handle) }), {})
  const owned = matches.some((match) => 'title' in routeMeta(match.handle))
  usePageMeta(owned ? merged : undefined)
}
