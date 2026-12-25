import { readFileSync } from 'node:fs'
import { brandColor } from '@push/shared'
import { describe, expect, it } from 'vitest'
import { productFiles } from '../../../lint/product-files'
import { createSessionStore } from '../session/session'
import { applyMockSearch } from '../../../src/app/mock-bootstrap'
import { MOCK_BRAND_COLORS } from '@push/shared/mock-brand'

const store = () => createSessionStore({ getItem: () => null, setItem: () => {}, removeItem: () => {} })

describe('mock brand colours', () => {
  it('keeps the palette pick until the mock url registers the board colours', async () => {
    await applyMockSearch('', store())
    expect(brandColor('누리클라우드')).not.toBe('#2B8A3E')
    await applyMockSearch('?mock&as=personal', store())
    expect(brandColor('누리클라우드')).toBe('#2B8A3E')
    expect(brandColor('김서준')).toBe('#3B5BDB')
    expect(brandColor('이지우')).not.toBe(brandColor('최지우'))
  })

  it('names the fixtures only in the mock layer', () => {
    const leaks = productFiles()
      .filter((file) => /\.tsx?$/.test(file) && !/(shared|core)\/api\/mock[^/]*\.ts$|(shared\/api|testing)\/mock\/|\.test\.tsx?$/.test(file))
      .filter((file) => Object.keys(MOCK_BRAND_COLORS).some((name) => readFileSync(file, 'utf8').includes(name)))
    expect(leaks).toEqual([])
  })
})
