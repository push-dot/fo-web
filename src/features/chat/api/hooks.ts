import {
  useInfiniteQuery,
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { conversationsDelete, conversationsRename, conversationsAll, conversationsMessages, conversationsTurns } from './fetchers'
import { ApiError, type AccessMode, type ConversationListItem, type ListEnvelope, type Settings } from '@push/api-client'
import { useSettings } from '../../auth'
import { meConsents, mePatchConsents, meUpdateSettings } from '../../../shared/api/operations'
import { AI_NOTICE_VERSION, shownAccessMode } from '../constants'

export const useEmployerConversations = () =>
  useQuery({
    queryKey: ['employer-conversations'],
    queryFn: conversationsAll,
  })

export const useDeleteConversation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await conversationsDelete(id)
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return
        throw error
      }
    },
    onSuccess: (_, id) => {
      queryClient.setQueryData<ListEnvelope<ConversationListItem>>(['employer-conversations'], (current) =>
        current
          ? {
              ...current,
              data: current.data.filter((item) => item.id !== id),
              page: { ...current.page, total: Math.max(0, (current.page.total ?? current.data.length) - 1) },
            }
          : current,
      )
      void queryClient.invalidateQueries({ queryKey: ['employer-conversations'] })
    },
  })
}

export const useRenameConversation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, revision, title }: { id: string; revision: number; title: string }) => {
      try {
        await conversationsRename(id, revision, title)
      } catch (error) {
        const list = await conversationsAll().catch(() => null)
        if (list) queryClient.setQueryData(['employer-conversations'], list)
        if (list?.data.find((item) => item.id === id)?.title !== title) throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employer-conversations'] }),
  })
}

const olderPage = (last: { page: { hasMore: boolean; nextCursor: string | null } }) =>
  last.page.hasMore ? (last.page.nextCursor ?? undefined) : undefined

export const useEmployerMessages = (id: string | undefined) =>
  useInfiniteQuery({
    queryKey: ['employer-messages', id],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => conversationsMessages(id ?? '', { cursor: pageParam }),
    getNextPageParam: olderPage,
    enabled: Boolean(id),
  })

export const useEmployerTurns = (id: string | undefined) =>
  useInfiniteQuery({
    queryKey: ['employer-turns', id],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => conversationsTurns(id ?? '', { cursor: pageParam }),
    getNextPageParam: olderPage,
    enabled: Boolean(id),
  })

const SETTINGS_KEY = ['settings']

export const accessModeMutation = (
  client: Pick<QueryClient, 'cancelQueries' | 'getQueryData' | 'setQueryData'>,
  save: (mode: AccessMode) => Promise<Settings>,
) => ({
  mutationFn: save,
  onMutate: async (mode: AccessMode) => {
    await client.cancelQueries({ queryKey: SETTINGS_KEY })
    const previous = client.getQueryData<Settings>(SETTINGS_KEY)
    if (previous) client.setQueryData<Settings>(SETTINGS_KEY, { ...previous, aiAccessMode: mode })
    return { previous }
  },
  onError: (_error: unknown, _mode: AccessMode, context?: { previous?: Settings }) => {
    if (context?.previous) client.setQueryData(SETTINGS_KEY, context.previous)
  },
  onSuccess: (next: Settings) => client.setQueryData(SETTINGS_KEY, next),
})

export const useAccessMode = () => {
  const client = useQueryClient()
  const settings = useSettings()
  const save = useMutation(
    accessModeMutation(client, (mode) => meUpdateSettings({ aiAccessMode: mode })),
  )
  const accessMode = shownAccessMode(settings.data?.aiAccessMode)
  return { accessMode, pick: save.mutate }
}

export const useAiNotice = () => {
  const client = useQueryClient()
  const consent = useQuery({ queryKey: ['consents'], queryFn: () => meConsents() })
  const confirm = useMutation({
    mutationFn: () => mePatchConsents({ aiTransfer: true, aiTransferVersion: AI_NOTICE_VERSION }),
    onSuccess: (next) => client.setQueryData(['consents'], next),
  })
  return { consent, confirm }
}
