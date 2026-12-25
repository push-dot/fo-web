export const OUTSIDE_TITLE = '이 앱 안에서는 Google 로그인을 할 수 없어요'
export const OUTSIDE_OPEN = { ios: 'Safari에서 열기', android: 'Chrome에서 열기' } as const
export const OUTSIDE_STEPS = {
  kakaotalk: {
    ios: '안 열리면 주소를 복사해서 Safari에 붙여 넣어 주세요',
    android: '안 열리면 주소를 복사해서 Chrome에 붙여 넣어 주세요',
  },
  naver: {
    ios: "아래쪽 ⋮ 메뉴에서 '기본 브라우저로 열기'를 눌러 주세요",
    android: "아래쪽 ⋮ 메뉴에서 '기본 브라우저로 열기'를 눌러도 돼요",
  },
  instagram: {
    ios: "오른쪽 위 ⋯ 메뉴에서 '외부 브라우저에서 열기'를 눌러 주세요",
    android: "오른쪽 위 ⋮ 메뉴에서 'Chrome에서 열기'를 눌러도 돼요",
  },
} as const
export const OUTSIDE_COPY = '주소 복사하기'
export const OUTSIDE_COPIED = '주소를 복사했어요'
export const OUTSIDE_COPY_FAILED = '복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요'
export const OUTSIDE_CLOSE = '닫기'
