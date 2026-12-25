import { describe, expect, it } from 'vitest'
import { applySourceIds } from './apply-source-ids'

const source = (id: string, origin: string, originalRemovedReason?: 'RESIDENT_NUMBER') => ({
  id,
  origin,
  originalRemovedReason,
})

describe('applySourceIds', () => {
  it('sends AI rows as documents and uploads as sources', () => {
    const sources = [source('doc', 'AI'), source('file', 'UPLOAD'), source('skip', 'UPLOAD')]
    expect(applySourceIds(sources, ['doc', 'file'])).toEqual({ documentIds: ['doc'], sourceIds: ['file'] })
  })

  it('never sends a file whose original was removed', () => {
    const sources = [source('doc', 'AI'), source('removed', 'UPLOAD', 'RESIDENT_NUMBER')]
    expect(applySourceIds(sources, ['doc', 'removed'])).toEqual({ documentIds: ['doc'], sourceIds: [] })
  })
})
