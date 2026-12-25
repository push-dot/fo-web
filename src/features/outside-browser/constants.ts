export const OUTSIDE_TITLE = '이 앱 안에서는 Google 로그인을 할 수 없어요'
export const OUTSIDE_OPEN = { ios: 'Safari에서 열기', android: 'Chrome에서 열기' } as const
const ANDROID_STEP = 'Chrome에서 열면 로그인할 수 있어요. 안 열리면 주소를 복사해서 붙여 넣어 주세요.'
const IOS_COPY_STEP = '주소를 복사해서 Safari에 붙여 넣으면 로그인할 수 있어요.'
const IOS_OPEN_STEP = 'Safari에서 열면 로그인할 수 있어요. 안 열리면 주소를 복사해서 붙여 넣어 주세요.'
export const OUTSIDE_STEPS = {
  kakaotalk: { ios: IOS_OPEN_STEP, android: ANDROID_STEP },
  naver: { ios: IOS_COPY_STEP, android: ANDROID_STEP },
  instagram: { ios: IOS_COPY_STEP, android: ANDROID_STEP },
  facebook: { ios: IOS_COPY_STEP, android: ANDROID_STEP },
  line: { ios: IOS_OPEN_STEP, android: ANDROID_STEP },
} as const
export const OUTSIDE_COPY = '주소 복사하기'
export const OUTSIDE_COPIED = '주소를 복사했어요'
export const OUTSIDE_COPY_FAILED = '복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요'
export const OUTSIDE_CLOSE = '닫기'
