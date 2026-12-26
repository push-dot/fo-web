import { ApiError } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { unanswered } from '@web/core/utils/server-reason'
import { meBlockUser, meUnblockUser } from './fetchers'

export const useBlockPerson = (userId: string, onDone: (gone: boolean) => void) => {
  const queryClient = useQueryClient()
  const finish = (gone: boolean) => {
    if (!gone) queryClient.setQueryData<object>(['profile', userId], (old) => old && { ...old, blocked: true })
    void queryClient.invalidateQueries()
    onDone(gone)
  }
  const block = useMutation({
    mutationFn: () => meBlockUser(userId),
    onSuccess: () => finish(false),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 404) finish(true)
    },
  })
  return { send: useSingleFlight<void>(block.mutate), pending: block.isPending, failed: block.isError, unknown: unanswered(block.error) }
}

export const useUnblockPerson = (userId: string, onDone: (error: unknown) => void) => {
  const queryClient = useQueryClient()
  const unblock = useMutation({
    mutationFn: () => meUnblockUser(userId),
    onSuccess: () => {
      void queryClient.resetQueries({ queryKey: ['profile', userId] })
      void queryClient.invalidateQueries()
      onDone(null)
    },
    onError: (error) => {
      if (unanswered(error)) void queryClient.invalidateQueries()
      onDone(error)
    },
  })
  return useSingleFlight<void>(unblock.mutate)
}
