import { describe, expect, it } from 'vitest'
import { inviteDevice } from './device'
import { inviteLocale } from './locale'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'

describe('invite device', () => {
  it('recognizes iPhone, iPad and iPadOS desktop user agents as iOS', () => {
    expect(inviteDevice(IPHONE, 5)).toBe('ios')
    expect(inviteDevice(IPAD, 5)).toBe('ios')
    expect(inviteDevice(MAC, 5)).toBe('ios')
  })

  it('recognizes Android and a computer', () => {
    expect(inviteDevice(ANDROID, 5)).toBe('android')
    expect(inviteDevice(MAC, 0)).toBe('computer')
  })
})

describe('invite locale', () => {
  it('uses Korean for Korean browser languages and English otherwise', () => {
    expect(inviteLocale('ko')).toBe('ko')
    expect(inviteLocale('ko-KR')).toBe('ko')
    expect(inviteLocale('en-US')).toBe('en')
    expect(inviteLocale('ja')).toBe('en')
    expect(inviteLocale(undefined)).toBe('en')
  })
})
