import { useEffect } from 'react'
import { useLocation, useMatches } from 'react-router-dom'
import { applyPageMeta, type PageMeta } from './page-meta'

export type RouteMeta = Pick<PageMeta, 'title' | 'absoluteTitle' | 'description' | 'image' | 'noindex' | 'path'>

const routeMeta = (handle: unknown): RouteMeta =>
  handle && typeof handle === 'object' && 'meta' in handle ? ((handle as { meta: RouteMeta }).meta ?? {}) : {}

export const usePageMeta = (meta: PageMeta | undefined) => {
  const { pathname } = useLocation()
  const { title, absoluteTitle, description, image, imageWidth, imageHeight, noindex, jsonLd, path } = meta ?? {}
  const active = meta !== undefined
  useEffect(() => {
    if (active)
      applyPageMeta(document, {
        title,
        absoluteTitle,
        description,
        image,
        imageWidth,
        imageHeight,
        noindex,
        jsonLd,
        path: path ?? pathname,
      })
  }, [active, title, absoluteTitle, description, image, imageWidth, imageHeight, noindex, jsonLd, path, pathname])
}

export const useRouteMeta = () => {
  const matches = useMatches()
  const merged = matches.reduce<RouteMeta>((all, match) => ({ ...all, ...routeMeta(match.handle) }), {})
  const owned = matches.some((match) => 'title' in routeMeta(match.handle))
  usePageMeta(owned ? merged : undefined)
  return owned
}
