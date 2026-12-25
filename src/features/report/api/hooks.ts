import { ApiError } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import { REPORT_COPY } from '../constants'
import type { ReportBody, ReportTarget } from '../types'
import { meContentReport } from './fetchers'

const GONE_KEYS = { post: [['post'], ['posts']], comment: [['comments']], user: [['profile']] }

export const reportFailure = (error: unknown, type: ReportTarget['targetType']) => {
  if (!(error instanceof ApiError)) return REPORT_COPY.failed
  if (error.status === 404) return REPORT_COPY.gone[type]
  if (error.status === 429) return REPORT_COPY.limit
  return error.status === 0 ? REPORT_COPY.unreachable : REPORT_COPY.failed
}

export const useSendReport = (type: ReportTarget['targetType']) => {
  const queryClient = useQueryClient()
  const report = useMutation({ mutationFn: meContentReport })
  const gone = report.error instanceof ApiError && report.error.status === 404
  const refresh = () => {
    if (gone) for (const queryKey of GONE_KEYS[type]) void queryClient.invalidateQueries({ queryKey })
  }
  return {
    send: useSingleFlight<ReportBody>(report.mutate),
    pending: report.isPending,
    sent: report.isSuccess,
    failure: report.isError ? reportFailure(report.error, type) : null,
    refresh,
  }
}
