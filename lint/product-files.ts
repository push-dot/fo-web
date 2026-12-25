import { existsSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const FOLDERS = ['src', 'apps', 'packages', 'worker']

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]))

export const productFiles = () => FOLDERS.map((folder) => join(ROOT, folder)).filter((folder) => existsSync(folder)).flatMap(walk)

export const placeless = (file: string) => relative(ROOT, file).replace(/^(src|packages|apps\/[^/]+)\//, '')
