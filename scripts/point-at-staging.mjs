import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const PRODUCTION = 'https://push-be.youngjoon568.workers.dev'
const STAGING = 'https://push-be-staging.youngjoon568.workers.dev'
const NOINDEX = '  X-Robots-Tag: noindex, nofollow\n'
const EVERY_PATH = /^\/\*\n/m

const replaced = (text, search, replacement, file) => {
  if (!text.includes(search)) throw new Error(`${file}: ${search.trim()} not found, so staging would reach production`)
  return text.replaceAll(search, replacement)
}

const unindexed = (text) => {
  if (!EVERY_PATH.test(text)) throw new Error('public/_headers: no /* block to mark as noindex')
  return text.replace(EVERY_PATH, (block) => `${block}${NOINDEX}`)
}

export const staged = {
  'public/_headers': (text) => unindexed(replaced(text, PRODUCTION, STAGING, 'public/_headers')),
  'packages/worker/constants.ts': (text) => replaced(text, PRODUCTION, STAGING, 'packages/worker/constants.ts'),
  'index.html': (text) => replaced(text, PRODUCTION, STAGING, 'index.html'),
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  for (const [file, change] of Object.entries(staged)) writeFileSync(file, change(readFileSync(file, 'utf8')))
