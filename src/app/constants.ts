import { LEGAL_OPERATOR, businessLines } from '@push/shared'

export const BRAND = 'Push.'
export const AUTH_BIZ = '기업'
export const AUTH_LOGOUT = '로그아웃'
export const CONTENT_ID = 'content'
export const SKIP_TO_CONTENT = '본문으로 건너뛰기'

export const NAV = {
  home: '홈',
  jobs: '채용공고',
  hub: '허브',
  social: '소셜',
  my: '마이',
  postings: '공고 관리',
  chat: '에이전트',
  login: '로그인',
  search: '검색',
  notifications: '알림',
  offers: '제안함',
  signup: '회원가입',
} as const

export const SEARCH_PLACEHOLDER = '공고, 사람, 글 검색'

export const ACCOUNT_MENU = {
  label: '계정 메뉴',
  settings: '설정',
  logout: '로그아웃',
  company: '회사 정보',
  members: '담당자 관리',
  plans: '기업 플랜',
} as const
export const FOOTER_LINKS = [
  { label: '이용약관', to: '/terms' },
  { label: '개인정보 처리방침', to: '/privacy' },
  { label: '고객센터' },
  { label: '기업 서비스' },
] as const
export const FOOTER_MARK = '© 2026 Push'
export const FOOTER_BUSINESS = businessLines(LEGAL_OPERATOR)
