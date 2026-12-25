import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { productFiles } from '../../../lint/product-files'
import { assetUrl } from './client'

describe('server image URLs', () => {
  it('load only from the API origin', () => {
    expect(assetUrl('https://tracker.example/p.png')).toBeUndefined()
    expect(assetUrl('//tracker.example/p.png')).toBeUndefined()
    expect(assetUrl('/api/v1/uploads/images/a.png')).toMatch(/\/api\/v1\/uploads\/images\/a\.png$/)
  })

  it('go through assetUrl wherever a page draws them', () => {
    const raw = productFiles()
      .filter((path) => /\.tsx$/.test(path) && !/\.test\./.test(path))
      .filter((path) => /<img[^>]*\ssrc=\{[^}]*(avatarUrl|logoUrl|imageUrl)[^}]*\}/.test(readFileSync(path, 'utf8').replace(/assetUrl\([^)]*\)/g, '')))
    expect(raw).toEqual([])
  })
})
