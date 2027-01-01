import type { EmploymentType } from '@push/api-client'
import * as z from 'zod4'
import { EMPLOYMENT_SCHEMA_TYPE } from '@web/features/postings/constants'
import { JOB_PAGE_SIZE } from '@web/pages/jobs/constants'
import { SITE_ORIGIN } from '@web/core/seo/constants'
import { API_BASE_URL, API_TIMEOUT_MS, POSTINGS_CACHE_SECONDS, POSTINGS_MAX, REQUIREMENTS_MAX, SHOWN_LIST_KEPT_SECONDS } from './constants'

const capped = <T extends z.ZodType>(item: T, max: number) =>
  z.preprocess((value) => (Array.isArray(value) ? value.slice(0, max) : value), z.array(item))

const postingSummary = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  location: z.string().catch(''),
  deadline: z.string().nullable().catch(null),
  status: z.enum(['DRAFT', 'OPEN', 'CLOSED']).optional().catch(undefined),
  closedAt: z.string().nullable().optional().catch(null),
  isSample: z.boolean().optional().catch(undefined),
})

const postingDetail = postingSummary.extend({
  description: z.string().catch(''),
  imageUrl: z.string().nullable().catch(null),
  requirements: capped(z.string(), REQUIREMENTS_MAX).catch([]),
  createdAt: z.string(),
  employmentType: z.custom<EmploymentType>((value) => typeof value === 'string' && value in EMPLOYMENT_SCHEMA_TYPE),
})

export type PostingSummary = z.infer<typeof postingSummary>

export type PostingDetail = z.infer<typeof postingDetail>

export type ApiResult<T> = { status: number; data: T | null; page?: object }

export const edgeCache = () => (globalThis as { caches?: { default?: Cache } }).caches?.default

let cacheWarned = false
const cacheFailed = (error: unknown) => {
  if (!cacheWarned) console.warn(`edge cache failed: ${error instanceof Error ? error.name : typeof error}`)
  cacheWarned = true
  return undefined
}

export const getData = async <T>(path: string, schema: z.ZodType<T>, timeout = API_TIMEOUT_MS, keptSeconds = 0): Promise<ApiResult<T>> => {
  try {
    const cache = keptSeconds ? edgeCache() : undefined
    const key = `${SITE_ORIGIN}/__api/${path}`
    const kept = await cache?.match(key).catch(cacheFailed)
    const response =
      kept ??
      (await fetch(`${API_BASE_URL}/${path}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(timeout),
      }))
    if (!response.ok) return { status: response.status, data: null }
    const text = await response.text()
    const body = z.object({ data: schema, page: z.looseObject({}).optional() }).safeParse(JSON.parse(text))
    if (!body.success) return { status: response.status, data: null }
    if (cache && !kept) await cache.put(key, new Response(text, { headers: { 'Cache-Control': `max-age=${keptSeconds}` } })).catch(cacheFailed)
    return { status: response.status, data: body.data.data, page: body.data.page }
  } catch {
    return { status: 0, data: null }
  }
}

const getPostings = <T>(path: string, schema: z.ZodType<T>) => getData(path, schema, API_TIMEOUT_MS, POSTINGS_CACHE_SECONDS)

export type Later = (work: Promise<unknown>) => void

export const fetchShownList = async (later: Later) => {
  const path = `postings?sort=latest&limit=${JOB_PAGE_SIZE}`
  const cache = edgeCache()
  const key = `${SITE_ORIGIN}/__api/shown/${path}`
  const read = async () => {
    const { data, page } = await getData(path, capped(postingSummary.loose(), JOB_PAGE_SIZE))
    if (!data?.length || !page) return null
    const readAt = Date.now()
    const headers = { 'Cache-Control': `max-age=${SHOWN_LIST_KEPT_SECONDS}`, 'x-read-at': String(readAt) }
    await cache?.put(key, new Response(JSON.stringify({ data, page }), { headers })).catch(cacheFailed)
    return { data, page, readAt }
  }
  try {
    const kept = await cache?.match(key).catch(cacheFailed)
    if (!kept) return await read()
    const readAt = Number(kept.headers.get('x-read-at'))
    const list = (await kept.json()) as { data: PostingSummary[]; page: object }
    if (Date.now() - readAt >= POSTINGS_CACHE_SECONDS * 1000) later(read().catch(cacheFailed))
    return { ...list, readAt }
  } catch (error) {
    cacheFailed(error)
    return null
  }
}

export const fetchPosting = (id: string) => getPostings(`postings/${encodeURIComponent(id)}`, postingDetail)

export const fetchShownPosting = (id: string) => getPostings(`postings/${encodeURIComponent(id)}`, postingDetail.loose())

export const fetchPostings = (limit: number) => getPostings(`postings?limit=${limit}`, capped(postingSummary, POSTINGS_MAX))
