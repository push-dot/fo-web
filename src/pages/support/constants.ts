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
  faqGroups: [
    {
      heading: '로그인과 입장',
      items: [
        {
          question: '인증번호가 오지 않아요',
          answer: '휴대폰 번호를 확인하고 문자 차단함을 살펴보세요. 약 3분 뒤에 인증번호를 다시 받을 수 있어요. 그래도 안 오면 이메일로 알려 주세요.',
        },
        {
          question: 'Push Bot은 누가 쓸 수 있나요?',
          answer: '처음 200명까지 들어올 수 있어요. 그 뒤에는 초대 링크가 필요해요. 링크 하나로 2명까지 들어와요. 자리가 없고 링크도 없으면 대기명단에 올라가요. PRO나 ULTRA를 구독 중이면 바로 들어와요.',
        },
      ],
    },
    {
      heading: '플랜과 크레딧',
      items: [
        {
          question: 'FREE, PRO, ULTRA는 뭐가 달라요?',
          answer: 'FREE는 매달 기본 크레딧을 받아요. PRO는 FREE의 15배, ULTRA는 60배를 받아요. PRO와 ULTRA는 Code를 쓸 수 있어요. 더 좋은 AI 모델을 써서 대화 한 번에 크레딧이 더 들어요.',
        },
        {
          question: '크레딧은 언제 줄고 언제 채워지나요?',
          answer: 'Bot과 Code를 쓰면 줄어요. FREE 플랜은 매달 1일 오전 9시부터 새 크레딧을 받아요. 구독자는 결제 주기가 새로 시작될 때 받아요. 남은 크레딧은 다음 달로 넘어가고, 따로 산 크레딧은 기한이 없어요. 남은 양은 앱의 ‘사용량’에서 확인해요.',
        },
        {
          question: '구독을 해지하고 환불받고 싶어요',
          answer: `iPhone 설정 › Apple ID › 구독에서 해지해요. 해지해도 결제한 기간이 끝날 때까지 쓸 수 있어요. 결제한 날부터 7일 안에는 쓰지 않은 만큼 돌려받을 수 있어요. 환불은 reportaproblem.apple.com이나 ${LEGAL_OPERATOR.contactEmail}로 요청해 주세요.`,
        },
      ],
    },
    {
      heading: 'Code와 연결',
      items: [
        {
          question: 'Code는 뭘 하나요?',
          answer: 'AI가 코드를 만들고 고쳐요. PRO와 ULTRA가 iPhone 앱에서 써요. 정해진 기간마다 쓸 수 있는 한도가 있어요. GitHub에 올리기 전에는 내 승인을 받아요.',
        },
        {
          question: '연결하면 무엇을 읽나요?',
          answer: 'Google 캘린더는 일정 제목과 시간을 읽고, 내가 추가하거나 승인한 일정만 넣어요. Google Drive와 Notion은 내가 고른 것만 읽어요. GitHub는 내가 허락한 저장소를 읽어요.',
        },
        {
          question: '연결을 끊으면 뭐가 지워지나요?',
          answer: '앱의 ‘마이’ › ‘앱 연결’에서 ‘연결 끊기’를 눌러요. 가져온 일정, 파일, 페이지를 지워요. 원본은 그대로예요. 대화와 기억에 이미 들어간 내용은 남아요.',
        },
      ],
    },
    {
      heading: '기억, 알림, 파일',
      items: [
        {
          question: 'Bot이 무엇을 기억하나요?',
          answer: '앱의 ‘메모리’는 처음에 꺼져 있어요. 켜면 대화 내용을 기억해 다음 답에 써요. 끄면 대화 기억은 바로 지워져요. Bot이 따로 저장한 기억은 남지만 답에 쓰지 않고, ‘메모리 보기’에서 지울 수 있어요.',
        },
        {
          question: '알림은 어디서 바꾸나요?',
          answer: '앱의 ‘마이’ › ‘알림 설정’에서 바꿔요. ‘Bot 알림’과 ‘제품 업데이트’를 따로 켜고 끌 수 있어요.',
        },
        {
          question: '파일이 안 올라가요',
          answer: '앱의 채팅에는 PDF, Word, 텍스트 파일을 올려요. 보관함에는 PDF와 Word 파일을 올려요. 파일 하나는 20MB까지예요. 스캔한 PDF는 앱에서만 올릴 수 있고, 스캔한 쪽이 20쪽까지예요. 암호가 걸렸거나 너무 긴 파일은 올릴 수 없어요. 주민등록번호 같은 민감한 번호는 가리고 올려 주세요. 번호를 찾으면 가리고 글자만 저장하지만, 못 찾는 번호도 있을 수 있어요.',
        },
      ],
    },
    {
      heading: '삭제와 탈퇴, 문의',
      items: [
        {
          question: '내 자료만 지울 수 있나요?',
          answer: '서류는 지우면 바로 목록에서 빠지고 30일 뒤 지워져요. 대화는 내가 지울 때까지 남아요. 기억은 앱에서 ‘모두 지우기’와 ‘대화 기억 지우기’로 지워요.',
        },
        {
          question: '계정은 어떻게 지우나요?',
          answer: '앱은 ‘마이’ › ‘계정’ › ‘회원 탈퇴’, 웹사이트는 ‘설정’ › ‘회원 탈퇴’를 눌러요. 30일 안에 다시 로그인하면 복구돼요. 30일이 지나면 정보를 지워요. 결제 기록은 법에 따라 거래한 날부터 5년 동안 따로 보관해요. 구독은 따로 해지해 주세요.',
        },
        {
          question: '문의는 어떻게 하나요?',
          answer: `${LEGAL_OPERATOR.contactEmail}로 메일을 보내 주세요. 앱에서는 ‘마이’ › ‘고객센터’를 눌러요. 쓰던 계정과 겪은 일을 함께 적어 주세요.`,
        },
      ],
    },
  ],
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
