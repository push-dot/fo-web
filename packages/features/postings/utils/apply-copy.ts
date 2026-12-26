import { APPLY_CONSENT } from '@push/shared'
import type { ListedSource } from '@web/core/api/sources'
import { isOriginalRemoved } from '@web/core/utils/masking'

export const APPLY_LOCK = '지원한 뒤에 서류나 프로필을 고쳐도 회사에는 지원할 때의 내용이 보여요.'
export const APPLY_CONSENT_ERROR = '동의 문구가 바뀌었어요. 새로고침한 뒤 다시 확인해 주세요.'
export const APPLY_CONSENT_REQUIRED_ERROR = `위의 ‘${APPLY_CONSENT.label}’를 체크한 뒤 다시 지원해 주세요.`
export const APPLY_COMPANY_MISSING = '회사 이름을 불러오지 못했어요. 새로고침해 주세요.'
export const APPLY_SENDING = '보내는 중…'
export const APPLY_RETRY = '다시 보내기'
export const APPLY_ERROR_TITLE = '지원을 보내지 못했어요'
export const APPLY_UNKNOWN_TITLE = '지원됐는지 확인하지 못했어요'
export const APPLY_UNKNOWN_BODY = '연결이 끊겼어요. 고른 서류는 그대로 있으니 다시 보내 주세요.'
export const APPLY_ERROR_BODY = '연결이 잠시 끊겼어요. 고른 서류는 그대로 있으니 다시 보내 주세요.'
export const APPLY_CANCEL = '취소'
export const APPLY_CLOSE = '닫기'
export const GROUP_PROFILE = '프로필'
export const GROUP_PUSH = 'Push 프로필'
export const GROUP_UPLOAD = '올린 파일'
export const PROFILE_TITLE = '내 프로필'
export const PUSH_BADGE = 'Push'
export const ORIGINAL_BADGE = '원본'

const DOCUMENT_KIND_LABELS: Record<string, string> = {
  resume: '이력서',
  portfolio: '포트폴리오',
  cover_letter: '자기소개서',
  career: '경력기술서',
  career_statement: '경력기술서',
  hub_profile: '프로필',
}

export const sourceKindLabel = (kind?: string | null) => {
  const key = kind?.trim().toLowerCase() ?? ''
  return DOCUMENT_KIND_LABELS[key] ?? ORIGINAL_BADGE
}
export const NO_DOCS_TITLE = '지원할 서류가 없어요'
export const NO_DOCS_BODY = 'Push 프로필을 만들거나 파일을 등록하면 바로 지원할 수 있어요.'
export const NO_DOCS_CTA = '서류 등록하기'
export const DOCS_PATH = '/me?tab=documents'

type ApplyProfile = { jobCategory?: string | null; careers: unknown[]; skills: unknown[] }

export const canApplyWithProfile = (profile: ApplyProfile | null | undefined) =>
  Boolean(profile?.jobCategory && (profile.careers.length || profile.skills.length))

export const applyConfirmLabel = (count: number) =>
  count === 0 ? '프로필로 지원하기' : `프로필과 서류 ${count}개로 지원하기`

export const applyPair = (company?: string | null, title?: string | null) =>
  [company, title].filter((part): part is string => Boolean(part)).join(' · ')

const seoulDay = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date)
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return { year: value('year'), month: value('month'), day: value('day') }
}

export const seoulWhen = (createdAt: string, now = new Date()) => {
  const created = seoulDay(new Date(createdAt))
  const today = seoulDay(now)
  if (created.year === today.year && created.month === today.month && created.day === today.day) return '오늘'
  return `${created.month}월 ${created.day}일`
}

type Described = Pick<ListedSource, 'createdAt' | 'pageCount'> & { company?: string | null; postingTitle?: string | null }

export const pushDocSub = (source: Described, now = new Date()) =>
  [source.company, source.postingTitle, source.createdAt ? seoulWhen(source.createdAt, now) : null].filter(Boolean).join(' · ')

export const uploadSub = (source: Described, now = new Date()) =>
  [source.createdAt ? seoulWhen(source.createdAt, now) : null, source.pageCount ? `${source.pageCount}쪽` : null].filter(Boolean).join(' · ')

export const fileBadge = (fileName: string) => fileName.split('.').pop()?.toUpperCase() ?? ''

export const profileSub = (roleLine: string, careers: number, skills: number) =>
  [roleLine, `경력 ${careers}개`, `기술 ${skills}개`].filter(Boolean).join(' · ')

export const defaultPicked = (sources: Pick<ListedSource, 'id' | 'origin' | 'originalRemovedReason'>[]) => {
  const firstPush = sources.find(
    (source) => source.origin === 'AI' && !isOriginalRemoved(source),
  )
  return firstPush ? [firstPush.id] : []
}

export const togglePick = (picked: string[], id: string) => (picked.includes(id) ? picked.filter((item) => item !== id) : [...picked, id])

export const APPLY_CONSENT_NEEDED = '필수 동의를 체크하면 지원할 수 있어요.'
