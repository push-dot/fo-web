import type { REPORT_REASONS } from './constants'

export type ReportTarget = { targetType: 'post' | 'comment' | 'user'; targetId: string }

export type ReportBody = ReportTarget & { reason: (typeof REPORT_REASONS)[number]['key']; note?: string }
