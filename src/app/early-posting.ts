import type { LoaderFunctionArgs } from 'react-router-dom'
import { isPostingId } from '../features/postings'
import { api } from '../shared/api/client'
import { storedLoad } from '../shared/utils/stored-detail'
import { queryClient } from './query-client'

export const askPostingEarly = ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ''
  const key = ['posting', id]
  if (isPostingId(id)) void queryClient.prefetchQuery({ queryKey: key, queryFn: storedLoad(key, () => api.postings.get(id)) })
  return null
}
