import type { ApplicationStage, EmployerStage } from '@push/api-client'
import { useQueries, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { integrationsGoogle as fetchGoogle } from '../../../shared/api/operations'
import {
  applicationsList,
  calendarEvents,
  postingsApplicant,
  postingsApplicantCounts,
  postingsApplicants,
  postingsSetApplicantStage,
} from './fetchers'
import { everyPage } from '../../../shared/utils/every-page'

export const useApplications = (enabled = true) =>
  useQuery({ queryKey: ['applications'], queryFn: () => everyPage(applicationsList), enabled })

export const useCalendar = (from: string, to: string, enabled: boolean) =>
  useQuery({
    queryKey: ['calendar', from, to],
    queryFn: () => calendarEvents(from, to),
    enabled,
  })

export const useGoogleIntegration = (enabled: boolean) =>
  useQuery({
    queryKey: ['integrations', 'google'],
    queryFn: () => fetchGoogle(),
    enabled,
    retry: false,
  })

export const useEmployerApplicant = (
  postingId: string | undefined,
  applicationId: string | undefined,
) =>
  useQuery({
    queryKey: ['employer-applicant', postingId, applicationId],
    queryFn: () => postingsApplicant(postingId ?? '', applicationId ?? ''),
    enabled: Boolean(postingId && applicationId),
  })

export const useEmployerApplicants = (
  postingId: string | undefined,
  stage: ApplicationStage | null | undefined,
  options?: { queryKey?: unknown[]; enabled?: boolean },
) =>
  useQuery({
    queryKey: options?.queryKey ?? ['employer-applicants', postingId, stage],
    queryFn: () =>
      stage
        ? postingsApplicants(postingId ?? '', { stage })
        : postingsApplicants(postingId ?? '', {}),
    enabled: options?.enabled ?? Boolean(postingId),
  })

export const useApplicantsByPosting = (postingIds: string[]) =>
  useQueries({
    queries: postingIds.map((postingId) => ({
      queryKey: ['employer-applicants', postingId, 'chat'],
      queryFn: () => postingsApplicants(postingId, {}),
    })),
    combine: (results) => ({
      lists: results.map((result) => result.data?.data ?? []),
      failed: results.some((result) => result.isError),
      retry: () => results.forEach((result) => void (result.isError && result.refetch())),
    }),
  })

export const useApplicantCounts = (postingId: string | undefined) =>
  useQuery({
    queryKey: ['employer-applicant-counts', postingId],
    queryFn: () => postingsApplicantCounts(postingId ?? ''),
    enabled: Boolean(postingId),
  })

type Move = { applicationId: string; stage: EmployerStage; expectedRevision: number }

export const useStageMove = (postingId: string | undefined) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ applicationId, stage, expectedRevision }: Move) =>
      postingsSetApplicantStage(postingId ?? '', applicationId, stage, expectedRevision),
    onSettled: async () => {
      await Promise.all(
        ['employer-applicants', 'employer-applicant-counts', 'employer-applicant'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key, postingId] }),
        ),
      )
    },
  })
}

export { calendarDelete, calendarUpdate } from '../../../shared/api/calendar'
