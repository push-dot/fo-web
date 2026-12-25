import { readFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT } from './boundaries.js'
import { productFiles } from './product-files'

const sources = productFiles()
  .filter((file) => /\.(tsx?|mjs|js)$/.test(file) && !file.split(sep).includes('node_modules'))
  .map((file) => ({ path: relative(ROOT, file), text: readFileSync(file, 'utf8') }))

const importing = (specifier: string) => {
  const pattern = new RegExp(`(?:from|import\\()\\s*['"]${specifier}['"]`)
  return sources.filter(({ text }) => pattern.test(text)).map(({ path }) => path)
}

describe('the two zod packages', () => {
  it('keeps zod 3 to the a2ui schemas', () => {
    expect(importing('zod')).toEqual(['packages/ui/a2ui/schemas.ts'])
  })

  it('takes version 4 from its own package, never from inside zod 3', () => {
    expect(importing('zod/v4')).toEqual([])
    expect(importing('zod4')).toContain('packages/worker/legal.ts')
  })
})
