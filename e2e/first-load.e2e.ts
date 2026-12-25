import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

const LIMITS = { js: 160_000, css: 34_000 }

const blocking = (extension: keyof typeof LIMITS) =>
  [...readFileSync('dist/index.html', 'utf8').matchAll(new RegExp(`(?:src|href)="(/assets/[^"]+\\.${extension})"`, 'g'))].reduce(
    (sum, [, path]) => sum + gzipSync(readFileSync(`dist${path}`)).length,
    0,
  )

for (const extension of ['js', 'css'] as const)
  test(`the ${extension} the first paint waits for stays under its limit`, () => {
    expect(blocking(extension)).toBeGreaterThan(0)
    expect(blocking(extension)).toBeLessThan(LIMITS[extension])
  })
