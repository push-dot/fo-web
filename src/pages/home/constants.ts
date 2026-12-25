import bookmarks from '@push/design-system/assets/icons-3d/bookmark.svg'
import jobs from '@push/design-system/assets/icons-3d/brief.svg'
import activity from '@push/design-system/assets/icons-3d/chart.svg'
import type { LandingShot } from './landing-texts'
import { HERO_SHOT_NAME } from './shot-sources'

export * from './landing-texts'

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

export const SHOT_WIDTH = 1320
export const SHOT_HEIGHT = 2868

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

export const HERO_SHOT: LandingShot = {
  name: HERO_SHOT_NAME,
  alt: '회사별 Bot 여섯 개의 새 소식이 목록으로 보이는 Push Bot 앱 홈 화면',
}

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
