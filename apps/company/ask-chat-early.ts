import { api } from '@web/core/api/client'
import { sessionStore } from '@web/core/session/session'
import { everyPage } from '@web/core/utils/every-page'
import { queryClient } from '@web/shell/query-client'

export const askChatEarly = () => {
  if (sessionStore.load()?.user?.accountType !== 'EMPLOYER') return null
  void queryClient.prefetchQuery({ queryKey: ['settings'], queryFn: () => api.me.settings() })
  void queryClient.prefetchQuery({ queryKey: ['company-postings'], queryFn: () => everyPage((page) => api.postings.mine(page)) })
  void queryClient.prefetchQuery({ queryKey: ['employer-conversations'], queryFn: () => everyPage((page) => api.conversations.list({ audience: 'EMPLOYER', ...page })) })
  return null
}
