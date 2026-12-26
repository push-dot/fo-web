import { describe, expect, it } from 'vitest'
import { isOriginalRemoved, isRepeatRemoved, rememberRemovedOriginals, removedName } from './removed-original'

const removed = (id: string, fileName: string) => ({
  id,
  fileName,
  originalRemovedReason: 'RESIDENT_NUMBER' as const,
})

const normal = (id: string, fileName: string) => ({ id, fileName, originalRemovedReason: null })

describe('removed originals', () => {
  it('treats any removal reason, known or not, as removed', () => {
    expect(isOriginalRemoved(removed('a', 'a.txt'))).toBe(true)
    expect(isOriginalRemoved({ originalRemovedReason: 'SOMETHING_NEW' })).toBe(true)
    expect(isOriginalRemoved(normal('b', 'b.pdf'))).toBe(false)
    expect(isOriginalRemoved({})).toBe(false)
  })

  it('compares file names without their extension', () => {
    expect(removedName('이력서.final.pdf')).toBe('이력서.final')
  })

  it('does not call the first removed file a repeat', () => {
    const file = removed('a', '이력서.pdf')
    expect(isRepeatRemoved(file, [file])).toBe(false)
  })

  it('finds another removed file with the same name but a different extension', () => {
    const first = removed('a', '이력서.pdf')
    const second = removed('b', '이력서.txt')
    expect(isRepeatRemoved(second, [first, second])).toBe(true)
  })

  it('remembers a removed file from earlier in the visit even after it leaves the list', () => {
    const memory = new Map<string, string>()
    const first = removed('a', '이력서.pdf')
    rememberRemovedOriginals(memory, [first, normal('n', '다른파일.pdf')])

    const second = removed('b', '이력서.txt')
    expect(isRepeatRemoved(second, [second], memory)).toBe(true)
    expect(isRepeatRemoved(second, [second], new Map())).toBe(false)
  })

  it('does not treat the same file as its own repeat', () => {
    const file = removed('a', '이력서.pdf')
    const memory = new Map<string, string>([['a', '이력서']])
    expect(isRepeatRemoved(file, [file], memory)).toBe(false)
  })
})
