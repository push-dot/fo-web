import { LEGAL_OPERATOR, businessLines } from '@push/shared'

export const RESTORED_NOTE = '탈퇴를 취소했어요. 계정을 다시 쓸 수 있어요.'
export const AUTH_BIZ = '기업'
export const AUTH_LOGOUT = '로그아웃'
export const SKIP_TO_CONTENT = '본문으로 건너뛰기'
export const HEADER_SEARCH_LABEL = '상단 검색'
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
  { label: '고객센터', to: '/support' },
] as const
export const FOOTER_MARK = '© 2026 Push'
export const FOOTER_BUSINESS = businessLines(LEGAL_OPERATOR)
