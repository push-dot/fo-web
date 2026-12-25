import { ApiError } from '@push/api-client'
import { unanswered } from '@web/core/utils/server-reason'

export type OfferFailure = { blocked: true } | { blocked: false; message: string }

export const offerFailure = (reason: unknown): OfferFailure => {
  if (reason instanceof ApiError && (reason.code === 'BLOCKED' || reason.code === 'FORBIDDEN' || reason.status === 404)) return { blocked: true }
  const message = unanswered(reason)
    ? '연결이 끊겨서 제안이 갔는지 확인하지 못했어요. 다시 눌러도 한 번만 보내요.'
    : reason instanceof ApiError && reason.code === 'COMPANY_NOT_VERIFIED' ? '회사 메일 인증을 마친 계정만 제안을 보낼 수 있어요.'
    : reason instanceof ApiError && reason.code === 'CONFLICT' ? '이미 제안을 보냈어요.' : '제안을 보내지 못했어요. 잠시 후 다시 시도해 주세요.'
  return { blocked: false, message }
}
