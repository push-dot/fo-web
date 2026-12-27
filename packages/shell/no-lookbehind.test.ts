import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { placeless, productFiles } from '../../lint/product-files'

const ROOTS = ['../../../../packages/api-client/src/', '../../../../packages/shared/src/'].map((path) => fileURLToPath(new URL(path, import.meta.url)))
const LOOKBEHIND = /\(\?<[=!]/
const LAZY_COPY = 'core/generated/'
const PROBE = "new RegExp('(?<=a)b')"

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  )

it('uses no lookbehind, which Safari before 16.4 cannot run', () => {
  const found = [...productFiles(), ...ROOTS.flatMap(walk)]
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && LOOKBEHIND.test(readFileSync(file, 'utf8').replace(PROBE, '')))
    .map(placeless)
    .filter((file) => !file.startsWith(LAZY_COPY))
  expect(found).toEqual([])
})
