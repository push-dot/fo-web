import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'
import { editorFailure } from './editor-failure'

describe('editorFailure', () => {
  it('surfaces the 409 conflict copy and a generic save failure otherwise', () => {
    expect(editorFailure(new ApiError('공고가 이미 바뀌었어요', 'REVISION_CONFLICT', 409))).toBe('공고가 이미 바뀌었어요')
    expect(editorFailure(new ApiError('공고가 이미 바뀌었어요', 'HTTP_ERROR', 409))).toBe('공고가 이미 바뀌었어요')
    expect(editorFailure(new ApiError('resource was modified', 'REVISION_CONFLICT', 409))).toBe('그사이에 공고가 바뀌었어요. 새로 고친 뒤 다시 저장해 주세요.')
    expect(editorFailure(new ApiError('nope', 'HTTP_ERROR', 500))).toBe('공고를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
    expect(editorFailure(new Error('offline'))).toBe('공고를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
  })
})

describe('a save the server refuses for one field', () => {
  it('names the field', () => {
    expect(editorFailure(new ApiError('location', 'VALIDATION_ERROR', 400, { field: 'location' }))).toBe('‘근무지’ 칸을 확인해 주세요.')
    expect(editorFailure(new ApiError('x', 'VALIDATION_ERROR', 400, { field: 'company' }))).toBe('공고를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
  })
})
