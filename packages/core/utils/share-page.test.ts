// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sharePage } from './share-page'

const copyText = vi.hoisted(() => vi.fn(async () => true))
vi.mock('./copy-text', () => ({ copyText }))

const url = 'https://push.test/posts/p1'
const sheet = (share: unknown) => Object.defineProperty(navigator, 'share', { value: share, configurable: true })

describe('sharePage', () => {
  afterEach(() => {
    sheet(undefined)
    copyText.mockClear()
  })

  it('says nothing after the sheet shared or the person closed it', async () => {
    sheet(vi.fn(async () => {}))
    expect(await sharePage({ url })).toBeNull()
    sheet(vi.fn(async () => Promise.reject(new DOMException('closed', 'AbortError'))))
    expect(await sharePage({ url })).toBeNull()
    expect(copyText).not.toHaveBeenCalled()
  })

  it('copies the link when the sheet fails or is missing, and tells whether it did', async () => {
    sheet(vi.fn(async () => Promise.reject(new DOMException('no', 'NotAllowedError'))))
    expect(await sharePage({ url })).toBe(true)
    sheet(undefined)
    copyText.mockResolvedValueOnce(false)
    expect(await sharePage({ url })).toBe(false)
  })
})
