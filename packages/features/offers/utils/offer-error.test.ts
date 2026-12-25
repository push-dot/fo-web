import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'
import { offerFailure } from './offer-error'

describe('offerFailure', () => {
  it('says why an account without a verified company cannot send, not to try again', () => {
    expect(offerFailure(new ApiError('verify your company mail', 'COMPANY_NOT_VERIFIED', 403))).toEqual({ blocked: false, message: '회사 메일 인증을 마친 계정만 제안을 보낼 수 있어요.' })
  })

  it('turns a 403 BLOCKED into the blocked state', () => {
    expect(offerFailure(new ApiError('blocked', 'BLOCKED', 403))).toEqual({ blocked: true })
  })

  it('says the offer was already sent on a conflict', () => {
    expect(offerFailure(new ApiError('dup', 'CONFLICT', 409))).toEqual({ blocked: false, message: '이미 제안을 보냈어요.' })
  })

  it('falls back to the retry copy for anything else', () => {
    expect(offerFailure(new Error('network'))).toEqual({ blocked: false, message: '제안을 보내지 못했어요. 잠시 후 다시 시도해 주세요.' })
  })
})

it('reads a 403 FORBIDDEN as closed, whether the profile takes no offers or not', () => {
  expect(offerFailure(new ApiError('forbidden', 'FORBIDDEN', 403))).toEqual({ blocked: true })
})

it('reads a profile that is gone while the sheet is open as closed', () => {
  expect(offerFailure(new ApiError('not found', 'NOT_FOUND', 404))).toEqual({ blocked: true })
})
