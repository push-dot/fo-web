import type { LoaderFunctionArgs } from 'react-router-dom'
import { isPostingId } from '@web/features/postings'
import { api } from '@web/core/api/client'
import { storedLoad } from '@web/core/utils/stored-detail'
import { queryClient } from './query-client'

export const askPostingEarly = ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ''
  const key = ['posting', id]
  if (isPostingId(id)) void queryClient.prefetchQuery({ queryKey: key, queryFn: storedLoad(key, () => api.postings.get(id)) })
  return null
}
