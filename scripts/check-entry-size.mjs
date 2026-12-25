import { readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const BASELINE_BYTES = 138484
const ALLOWED_GROWTH = 1.05

const dist = process.argv[2] ?? 'dist'
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const files = [...html.matchAll(/<(?:script[^>]+type="module"[^>]+src|link[^>]+rel="modulepreload"[^>]+href)="\/([^"]+\.js)"/g)].map((match) => match[1])
if (files.length === 0) throw new Error(`no entry script found in ${dist}/index.html`)

const bytes = files.reduce((sum, file) => sum + gzipSync(readFileSync(join(dist, file))).length, 0)
const APP_LIMITS = { 'dist-company': Math.round(140.6 * 1024), 'dist-personal': Math.round(139.4 * 1024) }
const limit = APP_LIMITS[basename(resolve(dist))] ?? Math.floor(BASELINE_BYTES * ALLOWED_GROWTH)
const kb = (value) => `${(value / 1024).toFixed(1)} KB`

if (bytes > limit) {
  console.error(
    `The entry script is ${kb(bytes)} gzip, over the limit of ${kb(limit)}. Every page downloads it: load the new code from a lazy route or with import(), or, if every first view needs it, raise BASELINE_BYTES in scripts/check-entry-size.mjs to ${bytes} and say why in the pull request.`,
  )
  process.exit(1)
}
console.log(`entry script ${kb(bytes)} gzip, limit ${kb(limit)}`)
