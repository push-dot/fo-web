import type { ListEnvelope, PageParams } from '@push/api-client'
import { useInfiniteQuery } from '@tanstack/react-query'

export const usePagedList = <T>(queryKey: unknown[], load: (page: PageParams) => Promise<ListEnvelope<T>>, enabled: boolean) =>
  useInfiniteQuery({
    queryKey,
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => load({ cursor: pageParam }),
    getNextPageParam: (last) => (last.page.hasMore ? (last.page.nextCursor ?? undefined) : undefined),
    select: ({ pages }) => ({ data: pages.flatMap((page) => page.data), page: pages[0]!.page }),
  })
