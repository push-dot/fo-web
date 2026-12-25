import { ESLint } from 'eslint'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PUBLIC, ROOT, moduleOf, resolved, unitOf } from './boundaries.js'
import { productFiles } from './product-files'

const eslint = new ESLint()

const broken = async (filePath: string, code: string) => {
  const [result] = await eslint.lintText(code, { filePath })
  return (result?.messages ?? []).map((message) => message.ruleId + ':' + message.messageId)
}

const cases = [
  ['apps/company/pages/a.ts', "import '@web/app-personal/pages/b'", 'web/layers:apps'],
  ['apps/personal/pages/a.ts', "import '../../company/pages/b'", 'web/layers:apps'],
  ['packages/features/chat/a.ts', "import '@web/app-company/pages/b'", 'web/layers:upward'],
  ['packages/core/api/a.ts', "import '@web/ui/dialog'", 'web/layers:direction'],
  ['packages/features/chat/a.ts', "import '@web/pages/jobs/jobs-page'", 'web/layers:direction'],
  ['packages/pages/jobs/a.ts', "import '@web/testing/mock'", 'web/layers:testing'],
  ['packages/pages/jobs/a.ts', "import '@web/features/chat/hooks'", 'web/layers:deep'],
  ['apps/company/pages/a.ts', "import '@web/features/chat/hooks'", 'web/layers:deep'],
  ['packages/features/chat/a.ts', "import '../billing/hooks'", 'web/layers:deep'],
  ['packages/features/chat/stuff.ts', 'export const one = 1', 'coding-hooks/feature-layout:root'],
  ['apps/company/pages/a.test.ts', "import '@web/app-personal/pages/b'", 'web/layers:apps'],
  ['packages/core/api/a.test.ts', "import '@web/app-company/pages/b'", 'web/layers:upward'],
  ['apps/company/pages/a.ts', "import '@web/core/not-listed'", 'web/layers:private'],
  ['src/app/a.ts', "import '../../packages/ui/not-listed'", 'web/layers:private'],
] as const

describe('import rules of the two applications', () => {
  it.each(cases)('%s refuses %s', async (filePath, code, rule) => {
    expect((await broken(filePath, code)).join()).toContain(rule.split(':')[0])
    if (rule.startsWith('web/')) expect(await broken(filePath, code)).toContain(rule)
  }, 30000)

  it('allows going down and the entry of a feature', async () => {
    expect(await broken('packages/pages/jobs/a.ts', "import '@web/features/chat'\n")).toEqual([])
    expect(await broken('apps/company/pages/a.ts', "import '@web/features/chat'\n")).toEqual([])
  }, 30000)
})

describe('public modules of the packages', () => {
  const importers = productFiles()
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/(?:from|import\()\s*'([^']+)'|^import '([^']+)'/gm)].map((match) => {
        const to = resolved(match[1] ?? match[2] ?? '', file)
        return { from: unitOf(file.slice(ROOT.length + 1)), to: to ? moduleOf(to) : '' }
      }),
    )

  it('are each imported from outside their package', () => {
    const stale = PUBLIC.filter((name: string) => !importers.some(({ from, to }) => to === name && from !== unitOf(name + '/')))
    expect(stale).toEqual([])
  })
})
