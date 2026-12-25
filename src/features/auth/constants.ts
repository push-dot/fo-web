export const PROVIDER_NAME = {
  google: 'Google',
  apple: 'Apple',
  github: 'GitHub',
} as const

export const PROVIDER_START_LABEL = {
  google: 'Google로 시작하기',
  apple: 'Apple로 시작하기',
  github: 'GitHub로 시작하기',
  phone: '휴대폰 번호로 시작하기',
} as const

export const providerLogin = (name: string) => `${name}로 로그인`

export const PHONE_TITLE = '휴대폰 번호를 입력해 주세요'

export const PHONE_LEAD =
  '로그인하고 지원할 때 확인하는 번호예요. 회사와 다른 사람에게는 보이지 않아요.'

export const PHONE_LABEL = '휴대폰 번호'

export const PHONE_SEND = '인증번호 받기'

export const PHONE_TAKEN_TITLE = '이미 가입된 번호예요'

export const PHONE_TAKEN_HEAD = '이 번호는 '

export const PHONE_TAKEN_TAIL = ' 계정과 연결돼 있어요.'

export const PHONE_TAKEN_APPLE = 'Apple로 가입한 계정이에요. 지금은 Push 앱에서 로그인해 주세요.'

export const PHONE_TAKEN_OTHER = '이 번호는 다른 계정과 연결돼 있어요.'

export const PHONE_OTHER = '다른 번호 입력하기'

export const CODE_TITLE = '인증번호를 입력해 주세요'

export const CODE_LEAD_TAIL = '로 6자리 번호를 보냈어요.'

export const CODE_PLACEHOLDER = '인증번호 6자리'

export const CODE_SUBMIT = '확인'

export const CODE_COOLDOWN_TAIL = ' 후에 다시 받을 수 있어요'

export const CODE_CHANGE = '번호 바꾸기'

export const CODE_RESEND = '인증번호 다시 받기'

export const CODE_WRONG = '인증번호가 맞지 않아요. 다시 확인해 주세요.'

export const CODE_EXPIRED = '인증번호가 만료됐어요. 새 번호를 받아 주세요.'

export const CODE_SEND_FAILED = '인증번호를 보내지 못했어요. 잠시 후 다시 시도해 주세요.'

export const CODE_SEND_LATER = '잠시 후에 다시 받을 수 있어요.'

export const CODE_LIMIT_DETAIL = '새 인증번호를 받아 다시 입력해 주세요.'

export const codeLimitTitle = (attempts: number) => `인증번호를 ${attempts}번 잘못 입력했어요`

export const CONSENT_TITLE = '서비스 이용에 동의해 주세요'

export const CONSENT_LEAD = '필수 항목에 동의하면 시작할 수 있어요.'

export const CONSENT_ALL = '전체 동의'

export const REQUIRED_TAG = '[필수]'

export const OPTIONAL_TAG = '[선택]'

export const TERMS_AGE = '만 14세 이상이에요'

export const TERMS_SERVICE = '서비스 이용약관'

export const TERMS_PRIVACY = '개인정보 수집·이용'

export const TERMS_MARKETING = '혜택·이벤트 알림 받기'

export const TERMS_VIEW = '보기'

export const TERMS_PRIVACY_POLICY = '개인정보 처리방침 보기'

export const CONSENT_SUBMIT = '동의하고 시작하기'

export const TERM_VIEW = {
  serviceTerms: '/terms',
  privacy: '/privacy-consent',
  marketing: '/marketing-consent',
} as const

export const VERIFY_MAIL_MISSING = '메일이 오지 않았나요?'

export const VERIFY_MAIL_RESEND = '인증 코드 받기'

export const VERIFY_MAIL_OTHER = '다른 이메일로 가입하기'

export const MAIL_CODE_TITLE = '메일로 받은 인증 코드를 입력해 주세요'

export const MAIL_CODE_LEAD_TAIL = '로 6자리 코드를 보냈어요. 10분 안에 입력해 주세요.'

export const MAIL_CODE_PLACEHOLDER = '인증 코드 6자리'

export const MAIL_CODE_RESEND = '인증 코드 다시 받기'

export const MAIL_CODE_CHANGE = '이메일 바꾸기'

export const MAIL_CODE_WRONG = '인증 코드가 맞지 않아요. 다시 확인해 주세요.'

export const MAIL_CODE_EXPIRED = '인증 코드가 만료됐어요. 새 코드를 받아 주세요.'

export const mailCodeLimitTitle = (attempts: number) => `인증 코드를 ${attempts}번 잘못 입력했어요`

export const MAIL_CODE_LIMIT_DETAIL = '새 코드를 받아 다시 입력해 주세요.'

export const REP_PHONE_TITLE = '가입하는 분의 휴대폰 번호를 입력해 주세요'

export const REP_PHONE_LEAD = '이 번호로 인증번호를 보내요. 다른 사람에게는 보이지 않아요.'

export const REP_PHONE_LABEL = '가입하는 분의 휴대폰 번호'

export const SMS_UNAVAILABLE = '지금은 문자 인증을 쓸 수 없어요. 잠시 뒤 다시 시도해 주세요.'

export const SIGNUP_RESTART = '가입 시간이 지났어요. 처음부터 다시 진행해 주세요.'

export const CODE_CHECK_FAILED = '확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'

export const SHOW_PASSWORD = '비밀번호 보기'

export const HIDE_PASSWORD = '비밀번호 숨기기'

export const LOGIN_FAILED_COPY = '로그인에 실패했어요'

export const LOGIN_UNREACHABLE_COPY = '연결이 끊겨 로그인하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'

export const TERMS_READ_FAILED =
  '번호는 확인했지만 로그인을 마치지 못했어요. 새 인증번호를 받아 다시 시도해 주세요.'

export const VERIFY_EXPIRED_TITLE = '가입 시간이 지났어요'

export const VERIFY_EXPIRED_WHY = '메일 인증을 마친 뒤 24시간 안에 가입을 끝내야 해요.'

export const VERIFY_EXPIRED_NEXT = '인증 코드를 다시 받아 기업 계정을 만들어 주세요.'

export const VERIFY_EXPIRED_TO = '받는 이메일'

export const PASSWORD_CHANGED_ACTION = '로그인하기'

export const VERIFY_INVALID_TITLE = '링크를 열 수 없어요'

export const VERIFY_INVALID_WHY = '링크가 잘못됐거나 이미 쓴 링크예요.'

export const VERIFY_INVALID_NEXT = '계정을 이미 만들었다면 로그인해 주세요.'

export const VERIFY_INVALID_RESTART = '처음부터 가입하기'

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

export const PASSWORD_LENGTH_COPY = '비밀번호가 너무 짧아요. 8자 이상, 영문과 숫자를 섞어 주세요.'

export const EMAIL_TAKEN_PERSONAL_COPY = '이 이메일은 개인 계정으로 가입되어 있어요'

export const EMAIL_TAKEN_EMPLOYER_COPY = '이 이메일은 기업 계정으로 가입되어 있어요. 기업 계정은 다른 이메일로 만들어 주세요.'

export const COMPANY_ONLY = {
  title: '기업 계정으로 볼 수 있는 화면이에요',
  body: '기업 계정은 다른 이메일로 만들어 주세요.',
  signup: '기업 계정 만들기',
  signupTo: '/signup?accountType=EMPLOYER',
  home: '홈으로 가기',
} as const

export const SIGNUP_KEPT_KEY = 'push-web-signup'

export const MAIL_CODE_TTL_MS = 600_000
