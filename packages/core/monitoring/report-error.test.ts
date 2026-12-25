// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REPORT_LIMIT, REPORT_PATH, STACK_MAX } from './constants'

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
    const [, blob] = beacon.mock.calls[0] as unknown as [string, Blob]
    const body = JSON.parse(await blob.text())
    expect(body.path).toBe('/invite/[code]')
    expect(body.message).not.toContain('ABCD1234')
    expect(body.stack).not.toContain('ABCD1234')
  })

  it('stops after the limit', async () => {
    const { reportError } = await load()
    for (let i = 0; i < REPORT_LIMIT + 3; i += 1) reportError(new Error('again'))
    expect(beacon).toHaveBeenCalledTimes(REPORT_LIMIT)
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
    expect(sendBeacon).toHaveBeenCalledTimes(2)
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
})
