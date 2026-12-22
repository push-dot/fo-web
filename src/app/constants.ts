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
  { label: '고객센터', to: '/support' },
  { label: '기업 서비스' },
] as const
export const FOOTER_MARK = '© 2026 Push'
export const FOOTER_BUSINESS = businessLines(LEGAL_OPERATOR)

const meta = (title: string, description?: string, noindex = false) => ({ meta: { title, description, noindex } })

export const ROUTE_HANDLE = {
  home: {
    meta: {
      title: 'Push Bot — 취업 준비를 맡기는 AI 비서',
      absoluteTitle: true,
      description: '공고 분석부터 서류 수정, 지원 관리까지. 취업 준비를 맡기는 AI 비서 Push Bot을 iPhone에서 만나 보세요.',
      image: '/images/push-bot/shot-home.png',
    },
  },
  jobs: meta('채용 공고', '개발자·디자이너·기획자 채용 공고를 직무, 경력, 지역별로 모아 봐요.'),
  search: meta('공고 검색', '관심 있는 채용 공고를 키워드로 찾아요.', true),
  terms: { meta: { title: '이용약관', path: '/terms' } },
  paidTerms: { meta: { title: '유료 서비스 이용약관', path: '/paid-terms' } },
  privacy: { meta: { title: '개인정보 처리방침', path: '/privacy' } },
  support: meta('고객 지원', 'Push와 Push Bot 문의 방법과 자주 묻는 질문이에요.'),
  privacyConsent: { meta: { title: '개인정보 수집·이용 동의', path: '/privacy-consent' } },
  marketingConsent: { meta: { title: '마케팅 정보 수신 동의', path: '/marketing-consent' } },
  login: meta('로그인', undefined, true),
  signup: meta('회원가입', undefined, true),
  authCallback: meta('로그인 확인 중', undefined, true),
  authVerify: meta('이메일 인증', undefined, true),
  authReset: meta('비밀번호 재설정', undefined, true),
  invite: meta('초대 수락', undefined, true),
  profile: meta('프로필', undefined, true),
  hub: meta('허브', undefined, true),
  social: meta('소셜', undefined, true),
  post: meta('게시글', undefined, true),
  my: meta('마이', undefined, true),
  offers: meta('제안함', undefined, true),
  offer: meta('제안 상세', undefined, true),
  notifications: meta('알림', undefined, true),
  settings: meta('설정', undefined, true),
  blocked: meta('차단 목록', undefined, true),
  employerVerify: meta('기업 인증', undefined, true),
  employerPostings: meta('공고 관리', undefined, true),
  employerPostingNew: meta('공고 등록', undefined, true),
  employerPostingEdit: meta('공고 수정', undefined, true),
  employerApplicants: meta('지원자', undefined, true),
  employerApplicant: meta('지원자 상세', undefined, true),
  employerChat: meta('에이전트', undefined, true),
  employerChatNew: meta('새 대화', undefined, true),
  employerChatThread: meta('대화', undefined, true),
  employerMembers: meta('멤버', undefined, true),
  employerPlans: meta('요금제', undefined, true),
  notFound: meta('페이지를 찾을 수 없어요', undefined, true),
} as const

export const ROUTE_ERROR_META = { title: '문제가 생겼어요', noindex: true } as const
