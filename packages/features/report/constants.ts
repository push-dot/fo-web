export const REPORT_REASONS = [
  { key: 'spam', label: '광고·도배' },
  { key: 'abuse', label: '욕설·괴롭힘' },
  { key: 'sexual', label: '음란물' },
  { key: 'privacy', label: '개인정보 노출' },
  { key: 'impersonation', label: '사칭' },
  { key: 'other', label: '기타' },
] as const

export const REPORT_NOTE_MAX = 500

export const REPORT_KEPT = {
  post: '신고한 글과 사진의 사본, 사유, 메모를 최대 3년 동안 보관하고 신고 처리와 분쟁 대응에만 써요.',
  comment: '신고한 댓글의 사본과 사유, 메모를 최대 3년 동안 보관하고 신고 처리와 분쟁 대응에만 써요.',
  user: '신고한 사람의 이름, 소개 글, 프로필 사진과 사유, 메모를 최대 3년 동안 보관하고 신고 처리와 분쟁 대응에만 써요.',
}

export const REPORT_COPY = {
  action: '신고하기',
  title: { post: '글 신고하기', comment: '댓글 신고하기', user: '사람 신고하기' },
  reason: '신고하는 이유',
  note: '자세한 내용 (선택)',
  untold: '상대에게는 알리지 않아요.',
  send: '신고 보내기',
  cancel: '취소',
  close: '닫기',
  done: '신고했어요. 알려 주셔서 고마워요.',
  gone: { post: '이미 사라진 글이에요.', comment: '이미 사라진 댓글이에요.', user: '지금은 신고할 수 없는 사람이에요.' },
  limit: '오늘은 더 신고할 수 없어요. 내일 다시 시도해 주세요.',
  unreachable: '인터넷 연결을 확인하고 다시 눌러 주세요.',
  failed: '신고를 보내지 못했어요. 잠시 후 다시 시도해 주세요.',
}
