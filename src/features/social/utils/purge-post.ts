import type { ListEnvelope, Post } from '@push/api-client'
import type { InfiniteData, QueryClient } from '@tanstack/react-query'

type Cached = ListEnvelope<Post> | InfiniteData<ListEnvelope<Post>>

const LIST_KEYS = [['posts'], ['my-posts'], ['my-commented-posts'], ['search', 'posts']]

const without = (list: ListEnvelope<Post>, id: string): ListEnvelope<Post> => {
  const data = list.data.filter((post) => post.id !== id)
  const total = list.page.total
  if (data.length === list.data.length || total === undefined) return { ...list, data }
  return { ...list, data, page: { ...list.page, total: total - 1 } }
}

export const purgePost = (client: QueryClient, id: string) => {
  for (const queryKey of LIST_KEYS) {
    client.setQueriesData<Cached>({ queryKey }, (old) => {
      if (!old) return old
      return 'pages' in old ? { ...old, pages: old.pages.map((page) => without(page, id)) } : without(old, id)
    })
    void client.invalidateQueries({ queryKey })
  }
  client.removeQueries({ queryKey: ['post', id], type: 'inactive' })
  client.removeQueries({ queryKey: ['comments', id], type: 'inactive' })
  void client.invalidateQueries({ queryKey: ['notifications'] })
}
