import { isWebView } from './bridge'

export type InAppBrowser = { app: 'kakaotalk' | 'naver' | 'instagram' | 'facebook' | 'line'; android: boolean }

const IN_APP_BROWSERS = [
  ['kakaotalk', /KAKAOTALK/i],
  ['naver', /NAVER\(inapp/i],
  ['instagram', /\bInstagram \d/],
  ['facebook', /\bFB(AN|AV|_IAB)\//],
  ['line', /\bLine\/\d/],
] as const

export const inAppBrowser = (userAgent = navigator.userAgent, ownApp = isWebView()): InAppBrowser | null => {
  if (ownApp) return null
  const found = IN_APP_BROWSERS.find(([, pattern]) => pattern.test(userAgent))
  return found ? { app: found[0], android: /Android/i.test(userAgent) } : null
}

export const openOutsideUrl = ({ app, android }: InAppBrowser, address: string) => {
  if (app === 'kakaotalk') return `kakaotalk://web/openExternal?url=${encodeURIComponent(address)}`
  if (app === 'line') {
    const url = new URL(address)
    url.searchParams.set('openExternalBrowser', '1')
    return url.href
  }
  if (!android) return null
  const { protocol, host, pathname, search } = new URL(address)
  return `intent://${host}${pathname}${search}#Intent;scheme=${protocol.slice(0, -1)};package=com.android.chrome;end`
}
