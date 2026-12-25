import { LEGAL_OPERATOR, businessLines, LEGAL_VERSION } from '@push/shared'
import { LEGAL_VERSION_11 } from '../shared/api/legal-versions'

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
  terms: { meta: { title: '이용약관', path: '/terms', description: 'Push를 쓸 때 서로 지킬 약속을 확인해요.' } },
  paidTerms: { meta: { title: '유료 서비스 이용약관', path: '/paid-terms', description: '유료 서비스의 결제, 해지, 환불 기준을 확인해요.' } },
  privacy: { meta: { title: '개인정보 처리방침', path: '/privacy', description: 'Push가 어떤 정보를 어떻게 다루는지 확인해요.' } },
  support: meta('고객 지원', 'Push와 Push Bot 문의 방법과 자주 묻는 질문이에요.'),
  privacyConsent: { meta: { title: '개인정보 수집·이용 동의', path: '/privacy-consent', description: '가입할 때 모으는 개인정보와 쓰는 목적을 확인해요.' } },
  marketingConsent: { meta: { title: '마케팅 정보 수신 동의', path: '/marketing-consent', description: '혜택과 소식을 받을 때 동의하는 내용을 확인해요.' } },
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

const olderVersion = (handle: { meta: { title: string; path: string; description: string } }, version: string) => ({
  meta: { ...handle.meta, path: `${handle.meta.path}/${version}`, noindex: true },
})

export const OLDER_LEGAL_HANDLE = {
  terms11: olderVersion(ROUTE_HANDLE.terms, LEGAL_VERSION_11),
  privacy11: olderVersion(ROUTE_HANDLE.privacy, LEGAL_VERSION_11),
  terms13: olderVersion(ROUTE_HANDLE.terms, LEGAL_VERSION),
  privacy13: olderVersion(ROUTE_HANDLE.privacy, LEGAL_VERSION),
  privacyConsent13: olderVersion(ROUTE_HANDLE.privacyConsent, LEGAL_VERSION),
  marketingConsent13: olderVersion(ROUTE_HANDLE.marketingConsent, LEGAL_VERSION),
}

export const ROUTE_ERROR_META = { title: '문제가 생겼어요', noindex: true } as const
