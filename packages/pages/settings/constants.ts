import type { Settings } from '@push/api-client'
import { LEGAL_OPERATOR } from '@push/shared'
import type { ThemeChoice } from '@web/core/utils/theme'

export const CONSENT_COPY =
  '내 서류와 평가 결과를 가공해 다른 사용자와 기업의 AI가 참고 자료로 써요'

export const SETTINGS_CHANNEL_NOTE = '웹에서는 알림함에 쌓여요. 푸시 알림은 앱에서 받아요.'

export const LOCALE_NOTE = '앱 화면과 에이전트 답변 언어가 함께 바뀌어요. 웹 화면은 한국어로만 보여요.'

export const HIDE_COMPANY_LABEL = '현재 회사 사람에게 커리어 상태 숨기기'

export const SETTINGS_LOAD_ERROR = '설정을 불러오지 못했어요.'

export const LOGIN_LABEL: Record<string, string> = {
  google: 'Google 계정으로 로그인',
  apple: 'Apple 계정으로 로그인',
  github: 'GitHub 계정으로 로그인',
  phone: '전화번호로 로그인',
  email: '이메일로 로그인',
}

export const CAREER_VISIBILITY: { key: Settings['careerStatusVisibility']; label: string }[] = [
  { key: 'everyone', label: '모두에게' },
  { key: 'followers', label: '팔로워에게만' },
  { key: 'private', label: '나만 보기' },
]

export const CONTACT_VISIBILITY: { key: Settings['contactVisibility']; label: string }[] = [
  { key: 'everyone', label: '모두에게' },
  { key: 'followers', label: '팔로워에게만' },
  { key: 'accepted', label: '제안 수락한 사람만' },
  { key: 'private', label: '나만 보기' },
]

export const LOCALES: { key: Settings['locale']; label: string }[] = [
  { key: 'ko', label: '한국어' },
  { key: 'en', label: 'English' },
]

export const THEME_LABEL: Record<ThemeChoice, string> = {
  light: '라이트',
  dark: '다크',
  system: '시스템',
}

export const SETTINGS_GROUPS = { notify: '알림', general: '일반', agent: '에이전트', hub: '허브 공개' } as const

export const SETTINGS_LABELS = {
  title: '설정',
  locale: '언어',
  theme: '테마',
  profilePublic: '프로필 공개',
  career: '커리어 상태 공개 범위',
  contact: '연락처 공개 범위',
  support: '고객센터',
  terms: '약관 및 정책',
  reference: '참고 데이터 제공',
  logout: '로그아웃',
  withdraw: '회원 탈퇴',
} as const

export const SUPPORT_MAIL = `mailto:${LEGAL_OPERATOR.contactEmail}`

export const LOGOUT_TITLE = '로그아웃할까요?'

export const REFERENCE_VERSION = '2.0'

export const REFERENCE_TITLE = '참고 데이터를 제공할까요?'

export const REFERENCE_ROWS = [
  { label: '쓰는 곳', text: '내 서류와 평가 결과를 가공해 다른 이용자와 기업의 AI가 서류를 쓰거나 검토할 때 참고해요.' },
  { label: '저장하는 정보', text: '직무, 연차, 적합도 점수와 항목별 점수, 플랜, 서류의 특징(수치를 썼는지, 기술을 구체적으로 썼는지 같은 정해진 항목). 서류의 문장, 이름, 연락처는 저장하지 않아요.' },
  { label: '보관 기간', text: '동의를 끄면 바로 지워요. 탈퇴하면 30일 뒤에 지워요.' },
  { label: '동의하지 않아도 돼요', text: '동의하지 않아도 에이전트를 그대로 쓸 수 있어요. 대신 다른 이용자의 참고 데이터도 쓰지 않아요.' },
] as const

export const REFERENCE_AGREE = '동의하기'

export const REFERENCE_DECLINE = '동의하지 않기'

export const REFERENCE_ON = '참고 데이터 제공을 켰어요'

export const REFERENCE_OFF = '참고 데이터 제공을 껐어요'

export const REFERENCE_FAILED = '바꾸지 못했어요. 잠시 후 다시 해 주세요.'

export {
  AI_TRANSFER_APP_ON_HINT,
  AI_TRANSFER_DESCRIPTION,
  AI_TRANSFER_DESCRIPTION_PERSONAL,
  AI_TRANSFER_LABEL,
  AI_TRANSFER_LABEL_EN,
  AI_TRANSFER_OFF_BODY_EMPLOYER,
  AI_TRANSFER_OFF_BODY_PERSONAL_APP,
  AI_TRANSFER_OFF_BODY_PERSONAL_BASE,
  AI_TRANSFER_STATE_OFF,
} from '@web/core/config/ai-consent'

export const AI_TRANSFER_OFF_TITLE = 'AI 제공사에 정보를 그만 보낼까요?'

export const AI_TRANSFER_OFF_CONFIRM = '끄기'

export const AI_TRANSFER_OFF_PENDING = '끄고 있어요'

export const AI_TRANSFER_OFF_WAITING = 'AI 사용을 끄고 있어요. 10초쯤 걸릴 수 있어요.'

export const AI_TRANSFER_WAIT_NOTICE_MS = 2_000

export const AI_TRANSFER_FAILED = '바꾸지 못했어요. 잠시 후 다시 해 주세요.'
export const SETTINGS_SAVE_FAILED = '설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
