import type { CareerStatus } from '@push/api-client'
import { tile } from '@push/design-system'

export const HUB_STATUS_ORDER: CareerStatus[] = ['seeking', 'feedback', 'satisfied']

export const DOCUMENT_EMPTY = '아직 등록한 서류가 없어요'

export const DOCUMENT_UPLOADED = '파일을 올렸어요'

export const DOCUMENT_INGEST = { reading: '읽는 중', failed: '읽지 못했어요' } as const

export const FOLLOW_EMPTY = '아직 팔로우한 사람이 없어요.'

export const FOLLOW_EMPTY_SUB = '허브에서 관심 있는 사람을 팔로우해 보세요.'

export const FOLLOW_EMPTY_ACTION = '허브 둘러보기'

export const FOLLOWING_LABEL = '팔로잉'

export const followCount = (count: number) => `팔로우한 사람 ${count}명`

export const PROFILE_SAVED = '프로필을 저장했어요'

export const DOCUMENT_AI_LABEL = '앱의 에이전트에서 만듦'

export const DROP_TITLE = '파일을 여기에 끌어다 놓으세요'

export const DROP_HINT = 'PDF, DOCX · 20MB까지'

export const LINK_EMPTY = '아직 모아 둔 링크가 없어요.'

export const LINK_FAILED = '링크를 불러오지 못했어요.'

export const LINK_ADD_FAILED = '링크를 추가하지 못했어요. 잠시 후 다시 시도해 주세요.'

export const LINK_NOTE = '에이전트에서 @언급으로 불러오거나, 서류를 고칠 때 근거로 써요.'

export const LINK_KINDS = [
  { key: 'all', label: '전체' },
  { key: 'job', label: '공고' },
  { key: 'github', label: 'GitHub' },
  { key: 'portfolio', label: '포트폴리오' },
  { key: 'blog', label: '블로그' },
  { key: 'other', label: '기타' },
] as const

export const PERSONAL_MENU = [
  { label: '프로필', to: '/me?tab=profile', icon: 'user' },
  { label: '서류', to: '/me?tab=documents', icon: 'doc' },
  { label: '내 링크', to: '/me?tab=links', icon: 'link' },
] as const

export const PERSONAL_ACTIVITY_MENU = [
  { label: '지원활동', to: '/me?tab=activity&chip=applications', icon: 'brief' },
  { label: '캘린더', to: '/me?tab=activity&chip=calendar', icon: 'calendar' },
  { label: '북마크', to: '/me?tab=activity&chip=bookmarks', icon: 'bookmark' },
  { label: '팔로우', to: '/me?tab=activity&chip=follows', icon: 'people' },
  { label: '게시글', to: '/me?tab=activity&chip=posts', icon: 'chat' },
] as const

export const EMPLOYER_MENU = [
  { label: '회사 정보', to: '/me?tab=company', icon: 'company' },
  { label: '담당자 관리', to: '/employer/members', icon: 'people' },
  { label: '기업 플랜', to: '/employer/plans', icon: 'card' },
] as const

export const EMPLOYER_ACTIVITY_MENU = [
  { label: '북마크', to: '/me?tab=activity&chip=bookmarks', icon: 'bookmark' },
  { label: '팔로우', to: '/me?tab=activity&chip=follows', icon: 'people' },
  { label: '게시글', to: '/me?tab=activity&chip=posts', icon: 'chat' },
] as const

export const PUSH_DOCS_TITLE = 'Push 프로필'

const UPLOADS_TITLE = '올린 파일'

export const UPLOADS_GROUP = (count: number) => `${UPLOADS_TITLE} · ${count}개`

export const DOCUMENT_COUNT = (count: number) => `내 서류 ${count}개`

export const DOCUMENT_UPLOAD = '파일 올리기'

export const DOCUMENT_REGISTER = '파일 등록'

export const DOCUMENT_VIEW = '보기'

export const MORE_LABEL = '더 보기'

export const DOCUMENT_UPLOADING = '올리는 중'

export const DOCUMENT_UPLOAD_CANCEL = '올리기 취소'

export const DOCUMENT_UPLOAD_UNKNOWN = '연결이 끊겨서 파일이 올라갔는지 확인하지 못했어요. 목록을 확인하고 다시 올려 주세요.'
export const DOCUMENT_UPLOAD_FAILED = '파일을 올리지 못했어요. 잠시 후 다시 시도해 주세요.'

export const DOCUMENT_BLANK_FILE = '내용이 없는 파일이에요. 다른 파일을 골라 주세요.'

export const DOCUMENT_UNREADABLE = '글자를 읽을 수 없는 파일이에요. 암호를 풀고, 열리는지 확인한 뒤 글자를 선택할 수 있는 PDF나 Word 파일로 올려 주세요. 너무 긴 파일은 나눠서 올려 주세요.'

export const DOCUMENT_TOO_BIG = (size: string) => `20MB까지 올릴 수 있어요 · 이 파일은 ${size}예요`

export const DOCUMENT_LOAD_FAILED = '서류를 불러오지 못했어요.'

export const DOCUMENT_OPEN_FAILED = '서류를 열지 못했어요'

export const POSTING_NOT_FOUND = '공고를 찾지 못했어요'

export const CLOSE_LABEL = '닫기'

export const RETRY_LABEL = '다시 시도'

export const UNDO_LABEL = '되돌리기'

export const CANCEL_LABEL = '취소'

export const SAVE_LABEL = '저장'

export const DELETE_LABEL = '삭제'

export const UNDO_MS = 5600

export const FRESH_MS = 4000

export const PUSH_DOC_MENU = {
  posting: '공고 보기',
  export: 'PDF로 내보내기',
  rename: '이름 바꾸기',
  remove: '삭제하기',
} as const

export const FILE_MENU = { view: '서류 보기', remove: '서류 삭제하기' } as const

export const DOCUMENT_DELETE = {
  title: '이 서류를 삭제할까요?',
  done: '서류를 삭제했어요',
  failed: '서류를 삭제하지 못했어요',
  referenced: '경력 기록에서 쓰고 있어 지울 수 없어요',
} as const

export const DOCUMENT_RENAME = {
  title: '서류 이름 바꾸기',
  body: '서류 목록과 지원할 때 이 이름으로 보여요.',
  placeholder: '서류 이름을 입력하세요',
  field: '서류 이름',
  clear: '지우기',
  done: '서류 이름을 바꿨어요',
  failed: '서류 이름을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.',
  max: 40,
} as const

export const LINK_ADD = '링크 추가'

export const LINK_ADD_CONFIRM = '추가'

export const LINK_FIELD = '링크'

export const LINK_HINT = '링크를 붙여넣으면 종류를 알아서 골라요.'

export const LINK_ADDED = '링크를 추가했어요'

export const LINK_KIND_EMPTY = '이 종류로 모아 둔 링크가 없어요.'

export const LINK_TILE = {
  job: tile.navy,
  github: tile.github,
  portfolio: tile.violet,
  blog: tile.cyan,
  other: tile.slate,
} as const

export const LINK_MENU = { open: '링크 열기', remove: '삭제하기' } as const

export const LINK_DELETE = {
  done: '링크를 삭제했어요',
  failed: '링크를 삭제하지 못했어요',
} as const

export const CAREER_NOW = '지금'

export const PROFILE_STATS = (counts: { following: number; followers: number; posts: number }) =>
  `${counts.following} 팔로잉 · ${counts.followers} 팔로워 · ${counts.posts} 게시글`

export const PROFILE_SECTIONS = { intro: '소개', careers: '경력', skills: '기술 스택' } as const

export const PROFILE_EDIT_BASIC = '기본 정보 편집'

export const PROFILE_EDIT = '편집'

export const EDIT_PARAM = 'edit'

export const PROFILE_EDIT_SUB = '허브에 이렇게 보여요 · 저장하면 바로 바뀌어요'

export const PROFILE_CHANGED_ELSEWHERE = '다른 곳에서 먼저 바뀌었어요. 한 번 더 저장해 주세요.'

export const PROFILE_NAME_MISSING = '이름을 입력해 주세요.'
export const PROFILE_PHOTO = {
  change: '사진 바꾸기',
  hint: 'JPG, PNG · 정사각형이 좋아요',
  failed: '사진을 올리지 못했어요',
  wrongType: 'JPG나 PNG 사진만 올릴 수 있어요.',
  unreachable: '연결이 끊겨 사진을 올리지 못했어요. 다시 골라 주세요.',
} as const

export const PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png']

export const PROFILE_FIELDS = {
  name: '이름',
  status: '구직 상태',
  headline: '한 줄 소개',
  job: '직군',
  tenure: '경력',
  intro: '소개',
  careers: '경력',
  skills: '기술 스택',
  unset: '선택 안 함',
} as const

export const PROFILE_LIMITS = { name: 20, headline: 40, intro: 500 } as const

export const PROFILE_SAVE_FAILED = '저장하지 못했어요'

export const SAVE_UNCONFIRMED = '연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.'

export const PROFILE_LOAD_FAILED = '프로필을 불러오지 못했어요.'

export const SKILL_ADD = '추가'

export const SKILL_PLACEHOLDER = '기술 이름'

export const SKILL_REMOVE = (skill: string) => `${skill} 빼기`

export const CAREER_ADD = '경력 추가'

export const CAREER_EDIT = '경력 편집'

export const CAREER_DONE = '완료'

export const CAREER_FIELDS = {
  company: '회사',
  role: '직무',
  start: '시작',
  end: '종료',
  endHint: '비워 두면 지금 다니는 회사로 보여요',
  description: '한 줄 설명',
} as const

export const TENURE_MAX = 20

export const TENURE_LABEL = (years: number) =>
  years <= 0 ? '신입' : years >= TENURE_MAX ? `${TENURE_MAX}년차 이상` : `${years}년차`

export const LINK_COPIED = '링크를 복사했어요'

export const OFFER_ONCE = '제안은 프로필마다 한 번 보낼 수 있어요'

export const VERIFIED_COMPANY = '재직 인증'
export const FOLLOW_UNKNOWN = '연결이 끊겨서 팔로우가 바뀌었는지 확인하지 못했어요. 다시 눌러 주세요.'
export const FOLLOW_FAILED = '팔로우를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'

export const FOLLOW_UNAVAILABLE = '지금은 팔로우할 수 없는 사람이에요.'

export const LINK_COPY_FAILED = '링크를 복사하지 못했어요. 주소창에서 복사해 주세요.'

export const CAREER_LIMITS = { count: 30, name: 200, description: 500 }

export const SKILL_LIMITS = { count: 50, name: 40 }

export const CAREER_PROBLEM = {
  format: '연도와 월을 2024-03처럼 적어 주세요.',
  future: '시작은 이번 달까지만 고를 수 있어요.',
  order: '종료가 시작보다 빨라요. 날짜를 확인해 주세요.',
}

export const LINK_PROBLEM = '주소를 확인해 주세요. 예: github.com/name'

export const BLOCKED_PROFILE_NOTE = '차단한 사람이에요.'
