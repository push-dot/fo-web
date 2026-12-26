import { decoded } from '../utils/decoded'
import { redactInviteCode } from '../utils/redact-invite'
import { APP_NAME, MESSAGE_MAX, REPORT_LIMIT, REPORT_PATH, RULE_NOT_LOADED, STACK_MAX } from './constants'

let sent = 0

const describe = (error: unknown) =>
  error instanceof Error
    ? { message: error.message, stack: error.stack ?? '' }
    : { message: String(error), stack: '' }

const loadMask = async () => {
  try {
    new RegExp('(?<=a)b').test('ab')
    return (await import('../generated/sensitive-numbers')).maskSensitiveNumbers
  } catch (error) {
    Object.assign(Object(error), { quiet: true })
    return null
  }
}

const send = async (error: unknown) => {
  try {
    const { message, stack } = describe(error)
    const path = decoded(window.location.pathname)
    const mask = await loadMask()
    const clean = (text: string) => redactInviteCode(mask ? mask(text) : text)
    const body = JSON.stringify({
      message: mask ? clean(message).slice(0, MESSAGE_MAX) : RULE_NOT_LOADED,
      stack: mask ? clean(stack).slice(0, STACK_MAX) : '',
      path: clean(mask ? path : `/${path.split('/')[1]}`.replace(/\p{Nd}/gu, '*')),
      build: new URL(import.meta.url).pathname,
      app: APP_NAME,
      version: import.meta.env.VITE_APP_VERSION ?? '',
    })
    navigator.sendBeacon(REPORT_PATH, new Blob([body], { type: 'application/json' }))
  } catch {
    return
  }
}

export const reportError = (error: unknown) => {
  if (import.meta.env.DEV || sent >= REPORT_LIMIT) return
  sent += 1
  void send(error)
}

const seen = new Set<string>()

export const reportOnce = (outcome: string, error: unknown) => {
  if (seen.has(outcome)) return
  seen.add(outcome)
  reportError(new Error(`${outcome}: ${error instanceof Error ? error.name : String(typeof error)}`))
}

export const watchErrors = () => {
  window.addEventListener('error', (event) => { if (event.error) reportError(event.error) })
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
}
