// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { maskSensitiveNumbers } from '../generated/sensitive-numbers'
import { vectors } from '@web/testing/sensitive-number-vectors'
import { MESSAGE_MAX, REPORT_LIMIT, REPORT_PATH, RULE_NOT_LOADED, STACK_MAX } from './constants'

const load = async () => {
  vi.resetModules()
  vi.stubEnv('DEV', false)
  return import('./report-error')
}

describe('reportError', () => {
  const beacon = vi.fn(() => true)

  beforeEach(() => {
    beacon.mockClear()
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    window.history.pushState({}, '', '/')
  })

  it('beacons a truncated report without the query string', async () => {
    const { reportError } = await load()
    const error = new Error('boom')
    error.stack = 'x'.repeat(STACK_MAX * 2)
    reportError(error)
    await vi.waitFor(() => expect(beacon).toHaveBeenCalled())
    const [path, blob] = beacon.mock.calls[0] as unknown as [string, Blob]
    const body = JSON.parse(await blob.text())
    expect(path).toBe(REPORT_PATH)
    expect(body.message).toBe('boom')
    expect(body.stack).toHaveLength(STACK_MAX)
    expect(body.path).not.toContain('?')
    expect(body.build).toContain('report-error')
    expect(body.app).toBe('push-fo-web')
  })

  it('replaces the invite code in the path, message and stack', async () => {
    const { reportError } = await load()
    window.history.pushState({}, '', '/invite/ABCD1234')
    const error = new Error('failed https://push.devcyjoon.tech/invite/ABCD1234')
    error.stack = 'at https://push.devcyjoon.tech/invite/ABCD1234/app.js:1:2'
    reportError(error)
    await vi.waitFor(() => expect(beacon).toHaveBeenCalled())
    const [, blob] = beacon.mock.calls[0] as unknown as [string, Blob]
    const body = JSON.parse(await blob.text())
    expect(body.path).toBe('/invite/[code]')
    expect(body.message).not.toContain('ABCD1234')
    expect(body.stack).not.toContain('ABCD1234')
  })

  it('stops after the limit', async () => {
    const { reportError } = await load()
    for (let i = 0; i < REPORT_LIMIT + 3; i += 1) reportError(new Error('again'))
    await vi.waitFor(() => expect(beacon).toHaveBeenCalledTimes(REPORT_LIMIT))
  })

  it('stays silent in dev', async () => {
    const { reportError } = await load()
    vi.stubEnv('DEV', true)
    reportError(new Error('dev'))
    expect(beacon).not.toHaveBeenCalled()
  })

  it('never throws when the beacon or the value fails', async () => {
    const { reportError } = await load()
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true })
    expect(() => reportError(new Error('no beacon'))).not.toThrow()
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
    expect(() => reportError(Object.create(null))).not.toThrow()
  })
})

describe('reporting an outcome once', () => {
  it('sends one report per outcome', async () => {
    vi.resetModules()
    vi.stubEnv('DEV', false)
    const sendBeacon = vi.fn(() => true)
    vi.stubGlobal('navigator', { sendBeacon })
    vi.stubGlobal('window', { location: { pathname: '/' } })
    const { reportOnce } = await import('./report-error')
    reportOnce('fonts not loaded', new TypeError('x'))
    reportOnce('fonts not loaded', new TypeError('x'))
    reportOnce('notice not marked read', 'x')
    await vi.waitFor(() => expect(sendBeacon).toHaveBeenCalledTimes(2))
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
})

describe('sensitive numbers in a report', () => {
  const beacon = vi.fn(() => true)
  const { today, masked, kept } = vectors()

  beforeEach(() => {
    beacon.mockClear()
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
  })

  afterEach(() => {
    vi.doUnmock('../generated/sensitive-numbers')
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.useRealTimers()
    window.history.pushState({}, '', '/')
  })

  const sent = async (report: typeof import('./report-error'), message: string, stack = message) => {
    beacon.mockClear()
    const error = new Error(message)
    error.stack = stack
    report.reportError(error)
    await vi.waitFor(() => expect(beacon).toHaveBeenCalled(), { interval: 1 })
    const [, blob] = beacon.mock.calls[0] as unknown as [string, Blob]
    return JSON.parse(await blob.text()) as Record<string, string>
  }

  it('masks every case of the shared list', async () => {
    vi.useFakeTimers({ now: new Date(today), toFake: ['Date'] })
    for (const { text } of masked) {
      const body = await sent(await load(), text)
      const hidden = maskSensitiveNumbers(text)
      expect([body.message, body.stack], text).toEqual([hidden.slice(0, MESSAGE_MAX), hidden.slice(0, STACK_MAX)])
      expect(body.message, text).not.toBe(text)
    }
  })

  it('leaves the kept cases as they are', async () => {
    vi.useFakeTimers({ now: new Date(today), toFake: ['Date'] })
    for (const text of kept) expect((await sent(await load(), text)).message, text).toBe(text.slice(0, MESSAGE_MAX))
  })

  it('leaves no half of a number at either cut', async () => {
    const at = (max: number) => `${'x'.repeat(max - 10)} 900101-1234567`
    const body = await sent(await load(), at(MESSAGE_MAX), at(STACK_MAX))
    expect(`${body.message}${body.stack}`).not.toContain('-12')
  })

  it('masks a number in the path', async () => {
    window.history.pushState({}, '', '/me/900101%201234567')
    expect((await sent(await load(), 'boom')).path).toBe('/me/900101 1******')
  })

  const UNMASKED = '/postings/900101-1234567'
  const bare = { message: RULE_NOT_LOADED, stack: '', path: '/postings' }

  it('sends no text and only the first part of the path when the rule does not load', async () => {
    vi.doMock('../generated/sensitive-numbers', () => {
      throw new SyntaxError('invalid group specifier name')
    })
    window.history.pushState({}, '', UNMASKED)
    expect(await sent(await load(), '900101-1234567')).toMatchObject(bare)
  })

  it('marks the failed load so that the page does not reload for it', async () => {
    const failed = new TypeError('Importing a module script failed.')
    vi.doMock('../generated/sensitive-numbers', () => ({
      get maskSensitiveNumbers(): never {
        throw failed
      },
    }))
    expect(await sent(await load(), 'boom')).toMatchObject({ message: RULE_NOT_LOADED, stack: '' })
    expect(failed).toMatchObject({ quiet: true })
  })

  it('hides the digits of the first part of the path without the rule', async () => {
    vi.doMock('../generated/sensitive-numbers', () => {
      throw new SyntaxError('invalid group specifier name')
    })
    window.history.pushState({}, '', '/900101-1234567/edit')
    expect((await sent(await load(), 'boom')).path).toBe('/******-*******')
  })

  it('does not ask for the rule in a browser without lookbehind', async () => {
    const asked = vi.fn(() => ({ maskSensitiveNumbers: (text: string) => text }))
    vi.doMock('../generated/sensitive-numbers', asked)
    const report = await load()
    vi.stubGlobal('RegExp', new Proxy(RegExp, {
      construct(target, [pattern, flags]) {
        if (pattern === '(?<=a)b') throw new SyntaxError('invalid group specifier name')
        return new target(pattern as string, flags as string)
      },
    }))
    window.history.pushState({}, '', UNMASKED)
    expect(await sent(report, '900101-1234567')).toMatchObject(bare)
    expect(asked).not.toHaveBeenCalled()
  })
})
