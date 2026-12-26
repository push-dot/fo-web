import { readFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT } from './boundaries.js'
import { productFiles } from './product-files'

// A reload that fails sets isError and isSuccess false while the data read before is still there.
const GATE = [
  /\bif \((?!.*\) void ).*(?<![!\w.])[\w.]+\.isError\b(?!\s*&&\s*!)/,
  /\.isError && !\w[\w.]*\.data\b/,
  /\bif \(!\w[\w.]*\.data\) return <ErrorState/,
  /\.isSuccess && (?:!|\w+ (?:>|===) 0 \? \(\s*$)/,
]

const NOT_A_RELOAD: Record<string, string> = {
  'if (consent.isError) {': 'the answered consent is returned above',
  'if (fresh.isError || !fresh.data) {': 'a read asked for to merge, which replaces nothing',
}

describe('a failure replaces what was read only through readFailed', () => {
  it('no screen is replaced on isError or isSuccess alone', () => {
    const found = productFiles()
      .map((file) => [relative(ROOT, file), readFileSync(file, 'utf8')] as const)
      .filter(([path]) => path.endsWith('.tsx'))
      .flatMap(([path, source]) => source.split('\n').filter((line) => !NOT_A_RELOAD[line.trim()] && GATE.some((gate) => gate.test(line))).map((line) => `${path}: ${line.trim()}`))
    expect(found).toEqual([])
  })
})
