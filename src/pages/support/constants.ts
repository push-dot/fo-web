import { LEGAL_OPERATOR, businessLines } from '@push/shared'

export const SUPPORT = {
  title: '고객 지원',
  intro: 'Push와 Push Bot을 쓰다가 막히면 아래에서 먼저 찾아보세요. 답이 없으면 이메일로 문의해 주세요.',
  services: {
    heading: '서비스',
    items: ['Push: 채용 공고와 이력서를 한곳에서 보는 서비스예요.', 'Push Bot: Push에서 대화로 일을 도와주는 AI 에이전트예요.'],
  },
  contact: {
    heading: '문의하기',
    body: '이메일로 보내 주시면 확인한 뒤 메일로 답변드려요. 쓰던 계정과 겪은 일을 함께 알려 주세요.',
    mailLabel: '이메일 문의',
  },
  faq: {
    heading: '자주 묻는 질문',
    items: [
      {
        question: '로그인이 안 되거나 인증번호가 오지 않아요',
        answer:
          '휴대폰 번호를 다시 확인하고, 문자 차단이나 스팸함을 살펴보세요. 1분이 지나도 오지 않으면 인증번호를 다시 요청해 주세요. 계속 안 오면 가입한 번호와 함께 이메일로 알려 주세요.',
      },
      {
        question: '구독을 해지하고 싶어요. 환불은 어떻게 받나요?',
        answer: `앱에서 결제한 구독은 Apple ID의 구독 관리에서 해지해요. 설정 앱에서 내 이름을 누르고 구독을 선택하면 돼요. 환불은 reportaproblem.apple.com에서 Apple에 요청하거나 ${LEGAL_OPERATOR.contactEmail}로 요청해 주세요. 결제한 날부터 7일 안에는 쓰지 않은 만큼 돌려받을 수 있어요.`,
      },
      {
        question: '회원 탈퇴는 어떻게 하나요?',
        answer:
          '앱이나 웹사이트의 설정에서 회원 탈퇴를 눌러요. 탈퇴를 신청하고 30일 동안은 다시 로그인해서 복구할 수 있고, 30일이 지나면 정보를 지워요. 구독은 탈퇴해도 해지되지 않으니 먼저 해지해 주세요.',
      },
      {
        question: 'Push Bot은 어떻게 쓰나요?',
        answer:
          'Push Bot은 선착순 200명에게 먼저 열어요. 초대 링크를 열면 입장할 수 있고, 한 사람이 2명까지 초대할 수 있어요. 초대받은 분도 2명을 초대할 수 있어요. 초대가 없으면 휴대폰 인증을 마친 뒤 대기명단에 올릴 수 있어요. Push 유료 구독 중이면 초대 없이 바로 입장해요. 초대제는 운영자가 정한 시점에 풀릴 수 있어요.',
      },
    ],
  },
  legal: {
    heading: '약관과 방침',
    links: [
      { label: '이용약관', to: '/terms' },
      { label: '개인정보 처리방침', to: '/privacy' },
    ],
  },
  operator: { heading: '운영자 정보', lines: businessLines(LEGAL_OPERATOR) },
} as const

export const SUPPORT_EMAIL = LEGAL_OPERATOR.contactEmail
