import { ApiError, type ApplicationStage, type EmployerStage } from '@push/api-client'
import { useQueries, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { integrationsGoogle as fetchGoogle } from '@web/core/api/operations'
import {
  applicationsGet,
  applicationsSent,
  applicationsWithdraw,
  applicationsList,
  calendarEvents,
  postingsApplicant,
  postingsApplicantCounts,
  postingsApplicants,
  postingsSetApplicantStage,
} from './fetchers'
import { everyPage } from '@web/core/utils/every-page'

export const useApplications = (enabled = true) =>
  useQuery({ queryKey: ['applications'], queryFn: () => everyPage(applicationsList), enabled })

const absent = (error: unknown) => error instanceof ApiError && (error.status === 404 || error.status === 400)

export const useApplication = (id: string) => {
  const query = useQuery({
    queryKey: ['application', id],
    queryFn: () => applicationsGet(id),
    refetchOnWindowFocus: 'always',
    retry: (count, error) => !absent(error) && count < 1,
  })
  return { application: query.data, gone: absent(query.error), failed: query.isError, retry: () => void query.refetch() }
}

type WithdrawOutcome = 'done' | 'moved' | 'failed' | 'unconfirmed'

export const useWithdrawApplication = (id: string, postingId: string | null | undefined, onOutcome: (outcome: WithdrawOutcome) => void) => {
  const client = useQueryClient()
  const refresh = () =>
    Promise.all([['application', id], ['applications'], ['posting', postingId], ['calendar']].map((queryKey) => client.invalidateQueries({ queryKey })))
  return useMutation({
    mutationFn: async (revision: number): Promise<WithdrawOutcome> => {
      try {
        await applicationsWithdraw(id, revision)
        return 'done'
      } catch (error) {
        const latest = await applicationsGet(id).catch(() => null)
        if (!latest) return 'unconfirmed'
        if (latest.stage === 'WITHDRAWN') return 'done'
        return error instanceof ApiError && error.status === 409 ? 'moved' : 'failed'
      }
    },
    onSuccess: async (outcome) => {
      await refresh()
      onOutcome(outcome)
    },
  })
}

export const useSentCopy = (id: string) => {
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['application', id, 'sent'],
    queryFn: () =>
      applicationsSent(id).catch(async (error: unknown) => {
        if (absent(error)) await client.invalidateQueries({ queryKey: ['application', id], exact: true })
        throw error
      }),
    retry: (count, error) => !absent(error) && count < 1,
  })
  return { sent: query.data, failed: query.isError, retry: () => void query.refetch() }
}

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
    mutationFn: async ({ applicationId, stage, expectedRevision }: Move) => {
      try {
        await postingsSetApplicantStage(postingId ?? '', applicationId, stage, expectedRevision)
      } catch (error) {
        const latest = await postingsApplicant(postingId ?? '', applicationId).catch(() => null)
        if (latest?.application.stage !== stage) throw error
      }
    },
    onSettled: async () => {
      await Promise.all(
        ['employer-applicants', 'employer-applicant-counts', 'employer-applicant'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key, postingId] }),
        ),
      )
    },
  })
}

export { calendarDelete, calendarUpdate } from '@web/core/api/calendar'
