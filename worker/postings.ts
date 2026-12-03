import { z } from 'zod'
import { API_BASE_URL, API_TIMEOUT_MS, JOBS_LIMIT } from './constants'

const postingSummary = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  location: z.string().catch(''),
  imageUrl: z.string().nullable().catch(null),
})

const postingDetail = postingSummary.extend({
  description: z.string().catch(''),
  requirements: z.array(z.string()).catch([]),
})

export type PostingSummary = z.infer<typeof postingSummary>

export type PostingDetail = z.infer<typeof postingDetail>

const getData = async <S extends z.ZodTypeAny>(path: string, schema: S): Promise<z.infer<S> | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const body = z.object({ data: schema }).safeParse(await response.json())
    return body.success ? body.data.data : null
  } catch {
    return null
  }
}

export const fetchPosting = (id: string) => getData(`postings/${encodeURIComponent(id)}`, postingDetail)

export const fetchPostings = () => getData(`postings?limit=${JOBS_LIMIT}`, z.array(postingSummary))
