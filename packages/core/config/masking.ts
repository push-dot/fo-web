export const MASKED_NOTICE = '주민등록번호 같은 민감한 번호를 가리고 글자만 저장했어요.'

export const HOLDS_FILES_NOTICE = '문서 안에 확인할 수 없는 파일이 있어서 글자만 저장했어요.'

export const TEXT_ONLY_NOTICE = '원본은 저장하지 않고 글자만 저장했어요.'

export const MASKED_KIND_NAMES: Readonly<Record<string, string>> = {
  RESIDENT_NUMBER: '주민등록번호',
  PASSPORT: '여권번호',
  DRIVER_LICENCE: '운전면허번호',
  CARD: '카드 번호',
  CARD_CODE: '카드 보안 코드',
  ACCOUNT: '계좌번호',
  HEALTH_INSURANCE: '건강보험증 번호',
  SSN: '사회보장번호',
}

export const maskedKindNotice = (name: string) => `${name}를 가리고 글자만 저장했어요.`

export const heldKindNotice = (name: string) => `사진에 ${name}가 있어서 올리지 않았어요. 다른 사진을 올려 주세요.`

export const HELD_NOTICE = '사진에 민감한 번호가 있어서 올리지 않았어요. 다른 사진을 올려 주세요.'

export const PICTURE_UPLOADS_OFF_CODE = 'PICTURE_UPLOADS_OFF'

export const PICTURE_UPLOADS_OFF_NOTICE = '지금은 사진을 올릴 수 없어요. 개인정보를 확인하는 기능을 준비하고 있어요.'

export const UPLOAD_REFUSALS: Readonly<Record<string, string>> = {
  PICTURE_NOT_READABLE: '사진 속 글자를 읽지 못해서 올리지 않았어요. 더 또렷한 JPG나 PNG 사진을 올려 주세요.',
  TEMPORARILY_UNAVAILABLE: '지금은 파일을 확인할 수 없어서 저장하지 않았어요. 잠시 뒤에 다시 올려 주세요.',
  PICTURE_LIMIT_REACHED: '오늘은 사진을 더 올릴 수 없어요. 내일 다시 올려 주세요.',
  [PICTURE_UPLOADS_OFF_CODE]: PICTURE_UPLOADS_OFF_NOTICE,
}

export const UNREADABLE_NOTICE = '글자를 읽을 수 없어서 올리지 않았어요. 글자를 선택할 수 있는 파일로 올려 주세요.'

export const UNREADABLE_REASONS: Readonly<Record<string, string>> = {
  SCANNED_PAGE: '스캔하거나 사진으로 찍은 쪽이 있어서 올리지 않았어요. 모든 쪽의 글자를 선택할 수 있는 파일로 올려 주세요.',
  LOCKED_OR_DAMAGED: '파일이 잠겨 있거나 손상돼서 올리지 않았어요. 암호를 풀고 파일이 열리는지 확인한 뒤 다시 올려 주세요.',
  TOO_LONG: '파일이 너무 길어서 올리지 않았어요. 나눠서 올려 주세요.',
}
