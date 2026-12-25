import { redactInviteCode } from '../utils/redact-invite'
import { APP_NAME, MESSAGE_MAX, REPORT_LIMIT, REPORT_PATH, STACK_MAX } from './constants'

let sent = 0

const describe = (error: unknown) =>
  error instanceof Error
    ? { message: error.message, stack: error.stack ?? '' }
    : { message: String(error), stack: '' }

export const reportError = (error: unknown) => {
  if (import.meta.env.DEV || sent >= REPORT_LIMIT) return
  sent += 1
  try {
    const { message, stack } = describe(error)
    const body = JSON.stringify({
      message: redactInviteCode(message).slice(0, MESSAGE_MAX),
      stack: redactInviteCode(stack).slice(0, STACK_MAX),
      path: redactInviteCode(window.location.pathname),
      build: new URL(import.meta.url).pathname,
      app: APP_NAME,
      version: import.meta.env.VITE_APP_VERSION ?? '',
    })
    navigator.sendBeacon(REPORT_PATH, new Blob([body], { type: 'application/json' }))
  } catch {
    return
  }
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
