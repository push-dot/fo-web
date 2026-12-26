import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const COPIES = ['packages/contracts/src/sensitive-numbers.ts', 'packages/contracts/src/sensitive-fold.ts', 'packages/contracts/sensitive-number-vectors.json']

const args = process.argv.slice(2)
const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : undefined
const { commit } = JSON.parse(readFileSync(join(ROOT, 'scripts/sensitive-numbers.pin.json'), 'utf8'))
if (!from && !/^[0-9a-f]{40}$/.test(commit)) throw new Error('scripts/sensitive-numbers.pin.json names no push-be commit')

const source = async (path) => {
  if (from) return readFileSync(join(from, basename(path)))
  const response = await fetch(`https://raw.githubusercontent.com/push-dot/push-be/${commit}/${path}`)
  if (!response.ok) throw new Error(`push-be ${commit} ${path}: ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

for (const path of COPIES) {
  const copy = join(ROOT, 'packages/core/generated', basename(path))
  const bytes = await source(path)
  if (!args.includes('--check')) writeFileSync(copy, bytes)
  else if (!bytes.equals(readFileSync(copy))) throw new Error(`${copy} differs from push-be: run node scripts/sensitive-numbers.mjs`)
}
console.log(args.includes('--check') ? 'the copies match push-be' : 'the copies are written')
