import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const ROOTS = ['../', '../../worker/', '../../../../packages/api-client/src/', '../../../../packages/shared/src/'].map((path) => fileURLToPath(new URL(path, import.meta.url)))
const LOOKBEHIND = /\(\?<[=!]/

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  )

it('uses no lookbehind, which Safari before 16.4 cannot run', () => {
  const found = ROOTS.flatMap(walk)
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && LOOKBEHIND.test(readFileSync(file, 'utf8')))
    .map((file) => relative(ROOTS[0]!, file))
  expect(found).toEqual([])
})
