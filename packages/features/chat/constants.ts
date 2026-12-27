import { type ToolRunState, ApiError, type AccessMode } from '@push/api-client'
import { UNREADABLE_NOTICE } from '@web/core/config/masking'
import { uploadRefusal } from '@web/core/utils/masking'
import type { ApprovalFailure } from './utils/chat-gate'
import { retryAfterSec } from '@web/core/api/retry-after'

export const DRAFT_TOOL = 'draft_posting'

export const PENDING_TOOL_STATES: readonly ToolRunState[] = ['run', 'wait']

export const HTTP_TOO_MANY_REQUESTS = 429

const DEFAULT_ACCESS_MODE = 'AUTO' as const

export const CHAT_LOADING = '대화를 불러오고 있어요'

export { AI_NOTICE_VERSION } from '@web/core/config/ai-consent'

export const AI_NOTICE_TITLE = '에이전트를 쓰기 전에 확인해 주세요'

export const AI_NOTICE_LEAD = '에이전트에 보낸 내용은 미국에 있는 업체로 가서 처리돼요.'

export const AI_NOTICE_ROWS = [
  { label: '보내는 정보', text: '요청과 대화, 첨부한 PDF, 공고, 지원자의 서류와 프로필 가운데 요청에 필요한 부분' },
  { label: '받는 곳', text: 'OpenRouter, Anthropic, Together AI, Fireworks.ai, Exa(공고를 만들 때 웹 검색)' },
  { label: '보내는 때', text: '에이전트에 요청할 때마다 암호화된 통신으로 보내요.' },
  { label: '보관 기간', text: 'OpenRouter는 응답을 받을 때까지, 다른 업체는 각자 정한 기간 동안 보관해요.' },
  { label: '원하지 않으면', text: '에이전트를 쓰지 않으면 돼요. 공고 등록과 지원자 관리는 그대로 쓸 수 있어요.' },
] as const

export const AI_NOTICE_POLICY = '개인정보 처리방침 보기'

export const AI_NOTICE_CONFIRM = '확인하고 시작하기'

export const AI_NOTICE_FAILED = '확인한 기록을 저장하지 못했어요. 잠시 후 다시 해 주세요.'

export const CHAT_FAILED = '대화를 불러오지 못했어요'

export const CHAT_GONE = '지워졌거나 없는 대화예요. 새 대화를 시작해 주세요.'

export const CHAT_LINK_LOST = '연결이 끊겼어요. 인터넷 연결을 확인하고 새로고침해 주세요.'

export const CHAT_STOP_FAILED = '멈추지 못했어요. 한 번 더 눌러 주세요'

export const CHAT_STOP_FORBIDDEN = '다른 담당자가 시작한 작업이라 멈출 수 없어요'

export const stopFailedText = (error: unknown) =>
  error instanceof ApiError && error.status === 403 && error.code === 'FORBIDDEN'
    ? CHAT_STOP_FORBIDDEN
    : CHAT_STOP_FAILED

export const CHAT_EMPTY = '아직 대화가 없어요'

export const PDF_LOCK = 'Ultra에서 외부 PDF를 올릴 수 있어요'

export const COMPOSER_LABEL = '메시지'

export const SEND_MESSAGE = '보내기'

export const DRAFT_POSTING = '공고 편집에서 열기'

export const DRAFT_SAME_POSTING = '이 공고 편집에서 열기'

export const DRAFT_NEW_POSTING = '새 공고로 열기'

export const DRAFT_BADGE = '초안'

export const CHAT_NEW = '새 대화'

export const CHAT_SHARED = '회사 대화 · 담당자 모두 볼 수 있어요'

export const CHAT_DELETE_LABEL = '대화 지우기'

export const CHAT_RENAME_LABEL = '대화 이름 바꾸기'

export const CHAT_RENAME_FIELD = '대화 이름'

export const CHAT_RENAME_SAVE = '저장'

export const CHAT_RENAME_CANCEL = '취소'

export const CHAT_TITLE_MAX = 300

export const chatRenameError = (error: unknown) => {
  if (error instanceof ApiError && error.status === 404) return CHAT_GONE
  if (error instanceof ApiError && error.code === 'REVISION_CONFLICT') return '다른 곳에서 먼저 바뀌었어요. 한 번 더 저장해 주세요.'
  return '이름을 바꾸지 못했어요. 다시 시도해 주세요.'
}

export const CHAT_DELETE_TITLE = '대화를 지울까요?'

export const CHAT_DELETE_BODY = '이 대화와 올린 PDF가 모두 지워지고 되돌릴 수 없어요. 회사 동료도 더는 볼 수 없어요.'

export const CHAT_DELETE_CONFIRM = '지우기'

export const CHAT_DELETE_FORBIDDEN = '관리자만 대화를 지울 수 있어요.'

export const CHAT_DELETE_FAILED = '대화를 지우지 못했어요. 다시 시도해 주세요.'

export const chatDeleteError = (error: unknown) =>
  error instanceof ApiError && error.status === 403 ? CHAT_DELETE_FORBIDDEN : CHAT_DELETE_FAILED

export const UPLOAD_STOPPED_NOTICE = '파일은 이미 이 대화에 올라갔어요. 지우려면 대화를 지워 주세요.'

export const COMPOSER_PLACEHOLDER = '메시지를 입력하세요'

export const ATTACH_LABEL = '공고·지원자'

export const ACCESS_MODE_GROUP = 'AI 실행 방식'

export const ACCESS_MODES = [
  { value: 'ALWAYS_ASK', label: '항상 묻기', description: '바꾸기 전에 매번 물어봐요' },
  {
    value: 'AUTO',
    label: '자동',
    description: '나만 바뀌는 일은 바로 하고, 다른 사람에게 닿는 일은 물어봐요',
  },
] as const satisfies readonly { value: AccessMode; label: string; description: string }[]

export const shownAccessMode = (saved: AccessMode | undefined): AccessMode =>
  ACCESS_MODES.find((mode) => mode.value === saved)?.value ?? DEFAULT_ACCESS_MODE

export const APPROVAL_FAILURE: Record<ApprovalFailure, string> = {
  resolved: '이미 답한 요청이에요',
  expired: '확인 시간이 지났어요. 다시 요청해 주세요.',
  failed: '답을 보내지 못했어요. 잠시 후 다시 시도해 주세요.',
}

export const CHAT_CREDITS = '크레딧이 모자라요. 충전하고 다시 보내 주세요.'

export const CHAT_CREDITS_CLOSED = '크레딧이 다 떨어졌어요. 결제는 아직 준비 중이에요.'

export const PLAN_REQUIRED_CLOSED =
  '이 기능은 상위 플랜에서 쓸 수 있어요. 결제는 아직 준비 중이에요.'

export const CHAT_BUSY = '지금 요청이 많아요. 잠시 후 다시 보내 주세요.'
export const CHAT_WRITING = '답변을 쓰고 있어요'

const STREAM_ERROR_TEXT: Record<string, string> = {
  NOT_CONFIGURED: '지금은 에이전트를 쓸 수 없어요. 잠시 뒤에 다시 해 주세요.',
  QUEUE_BUSY: '지금 요청이 많아요. 잠시 뒤에 다시 보내 주세요.',
  NOT_FOUND: CHAT_GONE,
  PLAN_REQUIRED: '플랜을 올리면 쓸 수 있어요.',
  FEATURE_DISABLED: CHAT_CREDITS,
  INSUFFICIENT_CREDITS: CHAT_CREDITS,
}

const DEFAULT_STREAM_ERROR_TEXT = '작업을 이어가지 못했어요. 다시 보내 주세요.'

const queueBusyText = (sec: number) => `지금 요청이 많아요. ${sec}초 뒤에 다시 보내 주세요.`

const billingLockedText = (sec: number) =>
  `결제 정보를 정리하고 있어요. ${sec}초 뒤에 다시 보내 주세요.`

const CLOSED_STREAM_ERROR_TEXT: Record<string, string> = {
  PLAN_REQUIRED: PLAN_REQUIRED_CLOSED,
  FEATURE_DISABLED: CHAT_CREDITS_CLOSED,
  INSUFFICIENT_CREDITS: CHAT_CREDITS_CLOSED,
}

export const refusesFile = (error: unknown) =>
  error instanceof ApiError && error.details?.field === 'file' && (error.code === 'VALIDATION_ERROR' || error.code === 'UNREADABLE_SOURCE')

export const streamErrorText = (error: unknown, paymentsOpen = true) => {
  if (!(error instanceof ApiError)) return DEFAULT_STREAM_ERROR_TEXT
  if (refusesFile(error)) return uploadRefusal(error) ?? UNREADABLE_NOTICE
  const sec = error.code === 'QUEUE_BUSY' ? retryAfterSec(error) : undefined
  if (sec)
    return error.details?.reason === 'BILLING_LOCKED' ? billingLockedText(sec) : queueBusyText(sec)
  return (
    (paymentsOpen ? undefined : CLOSED_STREAM_ERROR_TEXT[error.code]) ??
    STREAM_ERROR_TEXT[error.code] ??
    DEFAULT_STREAM_ERROR_TEXT
  )
}
export const CHAT_PEOPLE_FAILED = '지원자 목록을 불러오지 못했어요'
export const CHAT_PEOPLE_RETRY = '다시 시도'
