import { meContentReport as meContentReportOp } from '@web/core/api/operations'
import type { ReportBody } from '../types'

export const meContentReport = (body: ReportBody) => meContentReportOp(body)
