import type { ListEnvelope, PageParams } from '@push/api-client'

const PAGE_MAX = 100

export const everyPage = async <T>(load: (page: PageParams) => Promise<ListEnvelope<T>>): Promise<ListEnvelope<T>> => {
  let answer = await load({ limit: PAGE_MAX })
  const data = [...answer.data]
  while (answer.page.hasMore && answer.page.nextCursor) {
    answer = await load({ limit: PAGE_MAX, cursor: answer.page.nextCursor })
    data.push(...answer.data)
  }
  return { data, page: answer.page }
}
