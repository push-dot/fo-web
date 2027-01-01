import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const LIMITS = join(import.meta.dirname, 'page-limits.json')
const ALLOWED_GROWTH = 1.03

const args = process.argv.slice(2)
const write = args.includes('--write')
const dist = args.find((arg) => arg !== '--write')
if (!dist) throw new Error('usage: check-page-size.mjs <dist-company|dist-personal> [--write]')
const app = basename(resolve(dist)).replace(/^dist-/, '')

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const entry = [...html.matchAll(/<(?:script[^>]+type="module"[^>]+src|link[^>]+rel="(?:modulepreload|stylesheet)"[^>]+href)="(\/[^"]+\.(?:js|css))"/g)].map((match) => match[1])
if (entry.length === 0) throw new Error(`no entry script found in ${dist}/index.html`)

const sizes = new Map()
const size = (file) => sizes.get(file) ?? sizes.set(file, gzipSync(readFileSync(join(dist, file))).length).get(file)
const measured = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(join(dist, 'page-files.json'), 'utf8'))).map(([path, files]) => [path, [...new Set([...entry, ...files])].reduce((sum, file) => sum + size(file), 0)]),
)

const limits = JSON.parse(readFileSync(LIMITS, 'utf8'))
if (write) {
  limits[app] = Object.fromEntries(Object.entries(measured).map(([path, bytes]) => [path, Math.ceil(bytes * ALLOWED_GROWTH)]))
  writeFileSync(LIMITS, `${JSON.stringify(limits, null, 2)}\n`)
}
const own = limits[app] ?? {}
const problems = [
  ...Object.entries(measured).flatMap(([path, bytes]) => {
    if (!(path in own)) return [`${app} ${path}: ${bytes} bytes and no limit`]
    return bytes > own[path] ? [`${app} ${path}: ${bytes} bytes, over the limit of ${own[path]}`] : []
  }),
  ...Object.keys(own).filter((path) => !(path in measured)).map((path) => `${app} ${path}: a limit without a page`),
]
if (problems.length) {
  console.error(`${problems.join('\n')}\nLoad the new code with import(), or run node scripts/check-page-size.mjs ${dist} --write and say why in the pull request.`)
  process.exit(1)
}
console.log(`${app}: ${Object.keys(measured).length} pages within their size limits`)
