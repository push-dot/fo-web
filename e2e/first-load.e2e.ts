import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

const CSS_LIMIT = 34_000

test('the css the first paint waits for stays under its limit', () => {
  const bytes = [...readFileSync('dist/index.html', 'utf8').matchAll(/href="(\/assets\/[^"]+\.css)"/g)].reduce(
    (sum, [, path]) => sum + gzipSync(readFileSync(`dist${path}`)).length,
    0,
  )
  expect(bytes).toBeGreaterThan(0)
  expect(bytes).toBeLessThan(CSS_LIMIT)
})
