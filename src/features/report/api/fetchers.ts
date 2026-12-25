import { meContentReport as meContentReportOp } from '../../../shared/api/operations'
import type { ReportBody } from '../types'

export const meContentReport = (body: ReportBody) => meContentReportOp(body)
