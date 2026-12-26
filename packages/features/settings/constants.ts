export const DELETE_RETENTION =
  '30일 안에 다시 로그인하면 계정이 복구되고, 30일이 지나면 이력서·서류·글·댓글이 모두 삭제돼요. 삭제된 뒤에는 되돌릴 수 없어요. 결제 기록은 법에 따라 거래한 날부터 5년 동안 따로 보관해요.'
export const DELETE_NOT_BACK = '다시 로그인하면 계정은 돌아오지만, Google, Notion, GitHub 같은 앱 연결과 저장한 로그인 정보는 다시 등록해야 해요.'
export const DELETE_NOT_BACK_ADMIN = '다시 로그인하면 계정은 돌아오지만, Google, Notion, GitHub 같은 앱 연결과 저장한 로그인 정보, 결제 카드와 자동 결제는 다시 등록해야 해요.'

export const DELETE_SUBSCRIPTION =
  '구독은 탈퇴해도 자동으로 해지되지 않아요. App Store에서 직접 해지해 주세요.'

export const DELETE_FAILED = '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.'

type NotifyKey = 'notifyDeadline' | 'notifyOffer' | 'notifyComment' | 'notifyApplicationStage'

export const NOTIFY_ROWS: { key: NotifyKey; label: string; sub: string; personal: boolean }[] = [
  {
    key: 'notifyDeadline',
    label: '마감 임박 공고',
    sub: '북마크한 공고 마감 3일 전',
    personal: false,
  },
  { key: 'notifyOffer', label: '제안 받음', sub: '', personal: true },
  { key: 'notifyComment', label: '댓글과 답글', sub: '', personal: false },
  {
    key: 'notifyApplicationStage',
    label: '지원 상태 변경',
    sub: '기업이 내 지원 단계를 바꿨을 때',
    personal: true,
  },
]

export const DELETE_UNCONFIRMED = '연결이 끊겨서 탈퇴됐는지 확인하지 못했어요. 다시 눌러 주세요.'
export const WITHDRAW_TITLE = '회원 탈퇴할까요?'

export const WITHDRAW_CONFIRM = '탈퇴'

export const REAUTH = {
  title: '다시 로그인해 주세요',
  body: '탈퇴는 로그인한 지 10분 안에만 할 수 있어요. 다시 로그인한 뒤 탈퇴해 주세요.',
  close: '닫기',
  action: '다시 로그인',
} as const

export const ADMIN_TRANSFER = {
  title: '관리자를 먼저 넘겨 주세요',
  body: '관리자는 바로 탈퇴할 수 없어요. 담당자 관리에서 다른 담당자에게 관리자를 넘긴 뒤 탈퇴해 주세요.',
  close: '닫기',
  action: '담당자 관리로 가기',
} as const

export const BLOCKED_COPY = {
  title: '차단한 사람',
  back: '설정',
  intro: '차단한 사람과 나는 서로의 글, 댓글, 프로필, 제안을 볼 수 없어요.',
  note: '차단을 풀면 서로 다시 보이지만, 팔로우는 돌아오지 않아요. 차단하거나 풀어도 상대에게는 알리지 않아요.',
  empty: '차단한 사람이 없어요.',
  unblock: '차단 해제',
  unknown: '연결이 끊겨서 차단이 풀렸는지 확인하지 못했어요. 목록을 확인해 주세요.',
  failed: '차단을 풀지 못했어요. 잠시 후 다시 시도해 주세요.',
  loadFailed: '차단한 사람을 불러오지 못했어요.',
} as const


export const BLOCK_COPY = {
  action: '차단하기',
  menu: '더 보기',
  title: (name: string) => `${name}님을 차단할까요?`,
  body: '서로의 글, 댓글, 프로필, 제안이 보이지 않고 팔로우가 끊겨요. 상대에게는 알리지 않아요. 설정의 \'차단한 사람\'에서 풀 수 있지만, 팔로우는 돌아오지 않아요.',
  unblocked: '차단을 풀었어요',
  done: '차단했어요',
  unknown: '연결이 끊겨서 차단됐는지 확인하지 못했어요. 다시 눌러 주세요.',
  failed: '차단하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.',
  gone: '지금은 차단할 수 없는 사람이에요.',
} as const
