import { describe, expect, it, vi } from 'vitest'
import { inAppBrowser, openOutsideUrl } from './in-app-browser'

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; SM-S928N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36'
const ADDRESS = 'https://push.devcyjoon.tech/invites/abc?x=1'

describe('inAppBrowser', () => {
  it.each([
    [`${IOS} KAKAOTALK 25.8.0`, 'kakaotalk', false],
    [`${ANDROID};KAKAOTALK 2510800`, 'kakaotalk', true],
    [`${IOS} NAVER(inapp; search; 2000; 12.11.0; 15PRO)`, 'naver', false],
    [`${ANDROID} NAVER(inapp; search; 2000; 12.11.0)`, 'naver', true],
    [`${IOS} Instagram 405.0.0.27.78 (iPhone16,1; iOS 18_5)`, 'instagram', false],
    [`${ANDROID} Instagram 405.0.0.0.0 Android (35/15)`, 'instagram', true],
    [`${IOS} [FBAN/FBIOS;FBAV/530.0.0.0;FBBV/1;FBDV/iPhone16,1]`, 'facebook', false],
    [`${ANDROID} [FB_IAB/FB4A;FBAV/530.0.0.0;]`, 'facebook', true],
    [`${IOS} [FBAN/MessengerForiOS;FBAV/520.0.0.0;]`, 'facebook', false],
    [`${ANDROID} [FB_IAB/Orca-Android;FBAV/520.0.0.0;]`, 'facebook', true],
    [`${IOS} Safari Line/15.12.1`, 'line', false],
    [`${ANDROID} Line/15.12.1/IAB`, 'line', true],
  ])('names %s', (userAgent, app, android) => {
    expect(inAppBrowser(userAgent, false)).toEqual({ app, android })
  })

  it.each([
    `${IOS} Version/18.5 Safari/604.1`,
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36',
  ])('leaves a normal browser alone', (userAgent) => {
    expect(inAppBrowser(userAgent, false)).toBeNull()
  })

  it('leaves our own app alone', () => {
    expect(inAppBrowser(`${IOS} KAKAOTALK 25.8.0`, true)).toBeNull()
    vi.stubGlobal('window', { ReactNativeWebView: {} })
    expect(inAppBrowser(`${ANDROID} Instagram 405.0`)).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('openOutsideUrl', () => {
  it('asks KakaoTalk to open the same address', () => {
    expect(openOutsideUrl({ app: 'kakaotalk', android: false }, ADDRESS)).toBe(`kakaotalk://web/openExternal?url=${encodeURIComponent(ADDRESS)}`)
  })

  it.each([false, true])('adds the parameter LINE documents to the same address', (android) => {
    expect(openOutsideUrl({ app: 'line', android }, ADDRESS)).toBe(`${ADDRESS}&openExternalBrowser=1`)
  })

  it('hands the same address to Chrome on Android', () => {
    expect(openOutsideUrl({ app: 'naver', android: true }, ADDRESS)).toBe('intent://push.devcyjoon.tech/invites/abc?x=1#Intent;scheme=https;package=com.android.chrome;end')
  })

  it.each(['naver', 'instagram', 'facebook'] as const)('has no button for %s on iPhone', (app) => {
    expect(openOutsideUrl({ app, android: false }, ADDRESS)).toBeNull()
  })
})
