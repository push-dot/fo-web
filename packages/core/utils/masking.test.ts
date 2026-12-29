import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'

import { HELD_NOTICE, HOLDS_FILES_NOTICE, MASKED_NOTICE, TEXT_ONLY_NOTICE, PICTURE_UPLOADS_OFF_NOTICE, UNREADABLE_NOTICE } from '@web/core/config/masking'
import { attachedNotice, isMasked, maskedNotice, uploadRefusal } from './masking'

const refused = (code: string, status: number, details?: Record<string, unknown>) =>
  new ApiError('refused', code, status, details)

describe('maskedNotice', () => {
  it.each([
    [['RESIDENT_NUMBER'], '주민등록번호를 가리고 글자만 저장했어요.'],
    [['PASSPORT'], '여권번호를 가리고 글자만 저장했어요.'],
    [['DRIVER_LICENCE'], '운전면허번호를 가리고 글자만 저장했어요.'],
    [['CARD'], '카드 번호를 가리고 글자만 저장했어요.'],
    [['CARD_CODE'], '카드 보안 코드를 가리고 글자만 저장했어요.'],
    [['ACCOUNT'], '계좌번호를 가리고 글자만 저장했어요.'],
    [['HEALTH_INSURANCE'], '건강보험증 번호를 가리고 글자만 저장했어요.'],
    [['SSN'], '사회보장번호를 가리고 글자만 저장했어요.'],
    [['CARD', 'ACCOUNT'], MASKED_NOTICE],
    [['SOMETHING_NEW'], MASKED_NOTICE],
    [[], MASKED_NOTICE],
  ])('%j', (kinds, text) => {
    expect(maskedNotice({ maskedKinds: kinds })).toBe(text)
  })

  it.each([
    ['RESIDENT_NUMBER', [], MASKED_NOTICE],
    ['SENSITIVE_NUMBER', [], MASKED_NOTICE],
    ['HOLDS_FILES', [], HOLDS_FILES_NOTICE],
    ['HOLDS_FILES', ['PASSPORT'], '여권번호를 가리고 글자만 저장했어요.'],
    ['SOMETHING_NEW', [], TEXT_ONLY_NOTICE],
  ])('follows the reason %s with kinds %j', (originalRemovedReason, maskedKinds, text) => {
    expect(maskedNotice({ originalRemovedReason, maskedKinds })).toBe(text)
  })
})

describe('isMasked', () => {
  it('takes kinds or a removed original', () => {
    expect(isMasked({ maskedKinds: ['CARD'] })).toBe(true)
    expect(isMasked({ originalRemovedReason: 'SENSITIVE_NUMBER' })).toBe(true)
    expect(isMasked({ originalRemovedReason: 'RESIDENT_NUMBER' })).toBe(true)
    expect(isMasked({ maskedKinds: [], originalRemovedReason: null })).toBe(false)
    expect(isMasked({})).toBe(false)
  })
})

describe('attachedNotice', () => {
  it('counts a reason it does not know as a removed original', () => {
    expect(attachedNotice({ fileName: 'a.pdf', originalRemovedReason: 'SOMETHING_NEW' })).toBe(`a · ${TEXT_ONLY_NOTICE}`)
  })

  it('names the file of the answer, and says nothing when nothing was hidden', () => {
    expect(attachedNotice({ fileName: 'a.pdf', originalRemovedReason: 'SENSITIVE_NUMBER' })).toBe(`a · ${MASKED_NOTICE}`)
    expect(attachedNotice({ id: 'f1' })).toBeNull()
  })
})

describe('uploadRefusal', () => {
  it.each([
    ['PICTURE_NOT_READABLE', 422, '사진 속 글자를 읽지 못해서 올리지 않았어요. 더 또렷한 JPG나 PNG 사진을 올려 주세요.'],
    ['TEMPORARILY_UNAVAILABLE', 503, '지금은 파일을 확인할 수 없어서 저장하지 않았어요. 잠시 뒤에 다시 올려 주세요.'],
    ['PICTURE_LIMIT_REACHED', 429, '오늘은 사진을 더 올릴 수 없어요. 내일 다시 올려 주세요.'],
    ['PICTURE_UPLOADS_OFF', 422, PICTURE_UPLOADS_OFF_NOTICE],
  ])('%s', (code, status, text) => {
    expect(uploadRefusal(refused(code, status))).toBe(text)
  })

  it('names the kind of a picture that holds one known number', () => {
    expect(uploadRefusal(refused('PICTURE_HOLDS_NUMBER', 422, { maskedKinds: ['PASSPORT'] }))).toBe(
      '사진에 여권번호가 있어서 올리지 않았어요. 다른 사진을 올려 주세요.',
    )
    expect(uploadRefusal(refused('PICTURE_HOLDS_NUMBER', 422, { maskedKinds: ['SSN'] }))).toBe('사진에 사회보장번호가 있어서 올리지 않았어요. 다른 사진을 올려 주세요.')
    expect(uploadRefusal(refused('PICTURE_HOLDS_NUMBER', 422, { maskedKinds: ['CARD', 'ACCOUNT'] }))).toBe(HELD_NOTICE)
    expect(uploadRefusal(refused('PICTURE_HOLDS_NUMBER', 422, { maskedKinds: ['NEW'] }))).toBe(HELD_NOTICE)
    expect(uploadRefusal(refused('PICTURE_HOLDS_NUMBER', 422))).toBe(HELD_NOTICE)
  })

  it.each([
    ['SCANNED_PAGE', '스캔하거나 사진으로 찍은 쪽이 있어서 올리지 않았어요. 모든 쪽의 글자를 선택할 수 있는 파일로 올려 주세요.'],
    ['LOCKED_OR_DAMAGED', '파일이 잠겨 있거나 손상돼서 올리지 않았어요. 암호를 풀고 파일이 열리는지 확인한 뒤 다시 올려 주세요.'],
    ['TOO_LONG', '파일이 너무 길어서 올리지 않았어요. 나눠서 올려 주세요.'],
    ['SOMETHING_NEW', UNREADABLE_NOTICE],
    [undefined, UNREADABLE_NOTICE],
  ])('says why a file was not read: %s', (reason, text) => {
    expect(uploadRefusal(refused('UNREADABLE_SOURCE', 422, { field: 'file', reason }))).toBe(text)
  })

  it('leaves other failures to the screen', () => {
    expect(uploadRefusal(refused('INTERNAL', 500))).toBeNull()
    expect(uploadRefusal(new Error('x'))).toBeNull()
  })
})
