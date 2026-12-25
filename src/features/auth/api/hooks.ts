import { useQuery } from '@tanstack/react-query'
import { meBlocks as fetchBlocks } from '@web/core/api/operations'
import { authMe, meSettings } from './fetchers'
import { everyPage } from '@web/core/utils/every-page'

export const useAuthMe = (enabled = true) =>
  useQuery({ queryKey: ['auth', 'me'], queryFn: () => authMe(), enabled })

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: () => meSettings() })

export const useBlocks = (enabled = true) =>
  useQuery({ queryKey: ['blocks'], queryFn: () => everyPage(fetchBlocks), enabled })
