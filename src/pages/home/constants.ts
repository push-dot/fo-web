import bookmarks from '@push/design-system/assets/icons-3d/bookmark.svg'
import jobs from '@push/design-system/assets/icons-3d/brief.svg'
import activity from '@push/design-system/assets/icons-3d/chart.svg'

export const HOME_SHORTCUTS = [
  { key: 'jobs', label: '채용공고', hint: '조건으로 골라 보기', to: '/jobs', login: false },
  {
    key: 'bookmarks',
    label: '북마크',
    hint: '저장한 공고',
    to: '/me?tab=activity&chip=bookmarks',
    login: true,
  },
  {
    key: 'activity',
    label: '내 활동',
    hint: '진행 중인 지원',
    to: '/me?tab=activity&chip=applications',
    login: true,
  },
] as const

export const HOME_SECTIONS = [
  { sort: 'latest', title: '새로 올라온 공고' },
  { sort: 'deadline', title: '마감 임박 공고' },
  { sort: 'popular', title: '이번 주 많이 본 공고' },
] as const

export const OPEN_APPLICATION_STAGES = [
  'DISCOVERED',
  'PREPARING',
  'READY',
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'OFFER',
] as const

export const HOME_ERROR = {
  title: '공고를 불러오지 못했어요.',
  body: '잠시 후 다시 열어 주세요.',
} as const

export const HOME_SKELETON_CARDS = 5

export type ShortcutKey = 'jobs' | 'bookmarks' | 'activity'

export const SHORTCUT_ART: Record<ShortcutKey, string> = { jobs, bookmarks, activity }

export const APP_STORE_URL = 'https://apps.apple.com/kr/app/id6843635252'
export const APP_STORE_LABEL = 'App Store에서 받기'

export const SHOT_WIDTH = 1320
export const SHOT_HEIGHT = 2868

export type LandingShot = {
  src: string
  alt: string
}

export type LandingFeature = LandingShot & {
  title: string
  body: string
}

export type LandingStep = {
  title: string
  body: string
}

export type LandingPlan = {
  name: string
  price: string
  body: string
  note?: string
  highlight?: boolean
}

export type LandingFaq = {
  question: string
  answer: string
  link?: {
    to: string
    label: string
  }
}

export const HERO_SHOT: LandingShot = {
  src: '/images/push-bot/shot-home.png',
  alt: 'Push Bot 앱 홈 화면에서 공고와 지원 현황을 보여 주는 모습',
}

export const LANDING_FEATURES: readonly LandingFeature[] = [
  {
    title: '채용 공고 분석',
    body: '공고 링크나 글을 보내면 직무 요건과 내 경력을 비교해 줘요. 어디에 맞춰 서류를 고칠지도 짚어 줘요.',
    src: '/images/push-bot/shot-analysis.png',
    alt: '채용 공고의 직무 요건과 내 경력을 비교한 Push Bot 분석 화면',
  },
  {
    title: '서류 작성과 수정',
    body: '이력서와 자기소개서 초안을 쓰고, 공고에 맞게 다듬어요. 고친 내용은 버전으로 남아요.',
    src: '/images/push-bot/shot-resume.png',
    alt: '공고에 맞춰 이력서와 자기소개서를 고치는 Push Bot 화면',
  },
  {
    title: '지원 관리',
    body: '지원한 공고와 전형 단계를 한곳에서 봐요. 면접 일정과 메모도 함께 정리해요.',
    src: '/images/push-bot/shot-applications.png',
    alt: '지원한 공고와 전형 단계를 정리한 Push Bot 화면',
  },
  {
    title: '끝나면 알림',
    body: '분석과 서류 수정이 끝나면 iPhone 알림으로 알려 줘요. 기다리는 동안 다른 일을 해도 돼요.',
    src: '/images/push-bot/shot-materials.png',
    alt: '분석과 서류 수정이 끝났다는 알림을 보여 주는 Push Bot 화면',
  },
]

export const LANDING_STEPS: readonly LandingStep[] = [
  {
    title: '공고 보내기',
    body: 'Bot에 공고 링크나 글을 보내요.',
  },
  {
    title: 'Bot이 정리하고 서류 고치기',
    body: '요건을 분석하고, 내 서류를 공고에 맞게 다듬어요.',
  },
  {
    title: '알림 받고 지원하기',
    body: '끝났다는 알림을 받으면 결과를 확인하고 지원해요.',
  },
]

export const LANDING_PLAN_CREDIT_NOTE = '더 좋은 AI 모델을 써서 대화 한 번에 크레딧이 더 들어요.'

export const LANDING_PLANS: readonly LandingPlan[] = [
  {
    name: 'FREE',
    price: '0원',
    body: '매달 기본 크레딧으로 Bot을 써요.',
  },
  {
    name: 'PRO',
    price: '월 44,000원',
    body: '매달 FREE의 15배 크레딧을 받아요.',
    note: LANDING_PLAN_CREDIT_NOTE,
    highlight: true,
  },
  {
    name: 'ULTRA',
    price: '월 149,000원',
    body: '매달 FREE의 60배 크레딧을 받아요.',
    note: LANDING_PLAN_CREDIT_NOTE,
  },
]

export const LANDING_FAQS: readonly LandingFaq[] = [
  {
    question: '무료로 쓸 수 있나요',
    answer:
      'FREE 플랜으로 매달 기본 크레딧을 받아 쓸 수 있어요. 크레딧이 더 필요하면 PRO나 ULTRA를 구독하면 돼요. 두 플랜은 더 좋은 AI 모델을 써서 대화 한 번에 크레딧이 더 들어요.',
  },
  {
    question: 'Android도 있나요',
    answer: '지금은 iPhone에서만 쓸 수 있어요.',
  },
  {
    question: '내 서류는 안전한가요',
    answer: '서류는 암호화된 통신으로 주고받고, 권한을 확인해 나만 볼 수 있게 보관해요. 지원하면 고른 서류와 이름, 연락처, 프로필이 기업에 전달돼요.',
    link: {
      to: '/privacy',
      label: '개인정보 처리방침에서 자세히 보기',
    },
  },
  {
    question: '계정은 어떻게 지우나요',
    answer: '앱이나 웹사이트의 설정에서 회원 탈퇴를 누르면 돼요. Push와 Push Bot은 같은 계정이라 함께 탈퇴되고, 30일 안에 다시 로그인하면 복구할 수 있어요. 구독은 탈퇴해도 해지되지 않으니 먼저 해지해 주세요.',
  },
]
