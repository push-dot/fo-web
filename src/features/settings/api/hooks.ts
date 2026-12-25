import { ApiError } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useSingleFlight } from '../../../shared/utils/use-single-flight'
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
  return { send: useSingleFlight<void>(block.mutate), pending: block.isPending, failed: block.isError }
}

export const useUnblockPerson = (userId: string, onDone: (failed: boolean) => void) => {
  const queryClient = useQueryClient()
  const unblock = useMutation({
    mutationFn: () => meUnblockUser(userId),
    onSuccess: () => {
      queryClient.setQueryData<object>(['profile', userId], (old) => old && { ...old, blocked: false })
      void queryClient.invalidateQueries()
      onDone(false)
    },
    onError: () => onDone(true),
  })
  return useSingleFlight<void>(unblock.mutate)
}
