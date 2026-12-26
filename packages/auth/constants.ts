export const CALLBACK_PATH = '/auth/callback'

export const PUBLIC_PATHS = [
  '/',
  '/jobs',
  '/search',
  '/login',
  '/signup',
  '/auth/callback',
  '/auth/verify',
  '/auth/reset',
] as const

export const POSTING_PUBLIC_PATH = /^\/postings\/[^/]+$/

export const VERIFIED_EMPLOYER_PATHS = ['/employer/postings', '/employer/chat'] as const

export const EMPLOYER_LOGIN_PATHS = [
  '/employer/verify',
  '/employer/members',
  '/employer/plans',
] as const

export const INVITE_PATH = /^\/invites\/[^/]+$/

export const PASSWORD_MIN = 8

export const PASSWORD_MAX = 128

export const COMPANY_ONLY = {
  title: '기업 계정으로 볼 수 있는 화면이에요',
  body: '기업 계정은 다른 이메일로 만들어 주세요.',
  signup: '기업 계정 만들기',
  signupTo: '/signup?accountType=EMPLOYER',
  home: '홈으로 가기',
} as const

export const SIGNUP_KEPT_KEY = 'push-web-signup'

export const MAIL_CODE_TTL_MS = 600_000
export const SIGNUP_TOKEN_TTL_MS = 86_400_000

export const LOGIN_FAILED_COPY = '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.'

export const LOGIN_UNREACHABLE_COPY = '연결이 끊겨 로그인하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'

export const PASSWORD_LENGTH_COPY = '비밀번호가 너무 짧아요. 8자 이상 입력해 주세요.'

export const PASSWORD_LONG_COPY = '비밀번호가 너무 길어요. 128자 이하로 입력해 주세요.'

export const EMAIL_TAKEN_PERSONAL_COPY = '이 이메일은 개인 계정으로 가입되어 있어요'

export const EMAIL_TAKEN_EMPLOYER_COPY = '이 이메일은 기업 계정으로 가입되어 있어요. 기업 계정은 다른 이메일로 만들어 주세요.'
