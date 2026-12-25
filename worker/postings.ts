import type { EmploymentType } from '@push/api-client'
import { z } from 'zod/v4'
import { EMPLOYMENT_SCHEMA_TYPE } from '../src/features/postings/constants'
import { API_BASE_URL, API_TIMEOUT_MS, POSTINGS_MAX, REQUIREMENTS_MAX } from './constants'

const capped = <T extends z.ZodType>(item: T, max: number) => z.array(item).transform((items) => items.slice(0, max))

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

export type ApiResult<T> = { status: number; data: T | null }

export const getData = async <T>(path: string, schema: z.ZodType<T>, timeout = API_TIMEOUT_MS): Promise<ApiResult<T>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeout),
    })
    if (!response.ok) return { status: response.status, data: null }
    const body = z.object({ data: schema }).safeParse(await response.json())
    return { status: response.status, data: body.success ? body.data.data : null }
  } catch {
    return { status: 0, data: null }
  }
}

export const fetchPosting = (id: string) => getData(`postings/${encodeURIComponent(id)}`, postingDetail)

export const fetchShownPosting = (id: string) => getData(`postings/${encodeURIComponent(id)}`, postingDetail.loose())

export const fetchPostings = (limit: number) => getData(`postings?limit=${limit}`, capped(postingSummary, POSTINGS_MAX))
