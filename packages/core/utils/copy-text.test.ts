import { afterEach, describe, expect, it, vi } from 'vitest'

import { reportError } from '../monitoring'
import { copyText } from './copy-text'

vi.mock('../monitoring', () => ({ reportError: vi.fn() }))

afterEach(() => vi.unstubAllGlobals())

const browser = (secondWay: boolean) => {
  vi.stubGlobal('navigator', { clipboard: { writeText: async () => Promise.reject(new DOMException('no', 'NotAllowedError')) } })
  const area = { style: {}, setAttribute: () => undefined, select: () => undefined, remove: () => undefined }
  vi.stubGlobal('document', { createElement: () => area, body: { append: () => undefined }, execCommand: () => secondWay })
}

describe('copying text', () => {
  it('reports only when both ways fail, once', async () => {
    browser(true)
    await expect(copyText('a')).resolves.toBe(true)
    expect(reportError).not.toHaveBeenCalled()
    browser(false)
    await expect(copyText('a')).resolves.toBe(false)
    await expect(copyText('a')).resolves.toBe(false)
    expect(reportError).toHaveBeenCalledTimes(1)
  })
})
