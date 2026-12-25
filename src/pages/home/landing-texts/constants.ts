export type LandingShot = {
  name: string
  alt: string
}

export type LandingFeature = LandingShot & {
  title: string
  body: string
}

export type LandingFaq = {
  question: string
  answer: string
  link?: {
    to: string
    label: string
  }
}

export const LANDING_HERO = {
  title: 'Push Bot',
  tagline: 'Push의 iPhone 앱, 취업 준비를 맡기는 AI 비서',
  body: '공고 분석부터 서류 수정, 지원 알림까지 맡길 수 있어요.',
} as const

export const LANDING_FAQ_TITLE = '자주 묻는 질문'

export const LANDING_FEATURES: readonly LandingFeature[] = [
  {
    title: '채용 공고 분석',
    body: '공고 링크나 글을 보내면 직무 요건과 내 경력을 비교해 줘요. 어디에 맞춰 서류를 고칠지도 짚어 줘요.',
    name: 'shot-analysis-v2',
    alt: '새벽항해 백엔드 엔지니어 공고의 자격 요건, 우대 사항, 준비할 것을 Push Bot이 정리해 준 대화 화면',
  },
  {
    title: '서류 작성과 수정',
    body: '이력서와 자기소개서 초안을 쓰고, 공고에 맞게 다듬어요. 고친 내용은 버전으로 남아요.',
    name: 'shot-resume-v2',
    alt: '자기소개서 문단을 Push Bot이 고쳐 쓰고 고친 이유를 설명해 주는 대화 화면',
  },
  {
    title: '보관함',
    body: '올린 파일과 Bot이 쓴 서류를 한곳에 모아 둬요. 공고마다 고친 이력서도 바로 찾을 수 있어요.',
    name: 'shot-library-v2',
    alt: '이력서와 자기소개서 파일, 북마크한 공고를 모아 둔 Push Bot 보관함 화면',
  },
  {
    title: '지원 관리',
    body: '지원한 공고와 전형 단계를 한곳에서 봐요. 면접 일정과 메모도 함께 정리해요.',
    name: 'shot-applications-v2',
    alt: '지원한 공고 여섯 개와 각 공고의 전형 단계를 보여 주는 지원 내역 화면',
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
    question: 'Google 캘린더와 Google Drive는 왜 연결하나요',
    answer: '내가 동의하고 연결하면 Bot이 기본 캘린더의 일정을 읽어 질문에 답하고 빈 시간을 찾아요. 새 일정은 내가 확인한 뒤에만 넣어요. Google Drive에서는 내가 고른 파일만 읽어요. 둘 다 앱에서 언제든 연결을 끊을 수 있어요.',
    link: {
      to: '/privacy',
      label: '개인정보 처리방침에서 자세히 보기',
    },
  },
  {
    question: '계정은 어떻게 지우나요',
    answer: '앱은 ‘마이’ › ‘계정’ › ‘회원 탈퇴’, 웹사이트는 ‘설정’ › ‘회원 탈퇴’를 누르면 돼요. Push와 Push Bot은 같은 계정이라 함께 탈퇴되고, 30일 안에 다시 로그인하면 복구할 수 있어요. 구독은 탈퇴해도 해지되지 않으니 먼저 해지해 주세요.',
  },
]
