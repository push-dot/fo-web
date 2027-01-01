import { writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import type { Plugin, Rollup } from 'vite'
import { PAGE_MODULES, SHELL_MODULE } from './packages/worker/page-modules'

// A page that asks its own address has nothing to open early.
const API_PRECONNECT = /\n\s*<link rel="preconnect" href="https:\/\/push-be[^>]*>/

const pageFiles = (app: 'company' | 'personal', bundle: Rollup.OutputBundle) => {
  const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
  const closure = (start: Rollup.OutputChunk, found = new Set<Rollup.OutputChunk>()) => {
    if (found.has(start)) return found
    found.add(start)
    for (const name of start.imports) {
      const next = byName.get(name)
      if (next) closure(next, found)
    }
    return found
  }
  const chunkOf = (path: string, source: string) => {
    const chunk = chunks.find((item) => item.facadeModuleId === `${import.meta.dirname}/${source}`)
    if (!chunk) throw new Error(`no chunk for ${path}: ${source}`)
    return chunk
  }
  const entry = new Set(chunks.filter((chunk) => chunk.isEntry).flatMap((chunk) => [...closure(chunk)]))
  const css = (chunk: Rollup.OutputChunk) => [...(chunk.viteMetadata?.importedCss ?? [])]
  const inEntry = new Set([...entry].flatMap(css))
  const shell = [...closure(chunkOf('the shell', SHELL_MODULE))]
  return Object.fromEntries(
    Object.entries({ ...PAGE_MODULES.shared, ...PAGE_MODULES[app] }).map(([path, sources]) => {
      const needed = [...shell, ...sources.flatMap((source) => [...closure(chunkOf(path, source))])].filter((chunk) => !entry.has(chunk))
      const names = [...needed.map((chunk) => chunk.fileName), ...needed.flatMap(css).filter((name) => !inEntry.has(name))]
      return [path, [...new Set(names)].map((name) => `/${name}`)]
    }),
  )
}

export const appBuild = (app: 'company' | 'personal'): Plugin => ({
  name: 'push-app',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace('/src/main.tsx', `/apps/${app}/main.tsx`).replace(process.env.VITE_OWN_API === '1' ? API_PRECONNECT : '', ''),
  },
  generateBundle(_, bundle) {
    this.emitFile({ type: 'asset', fileName: 'release.json', source: JSON.stringify({ app, version: process.env.VITE_APP_VERSION ?? '', pushFe: process.env.PUSH_FE_SHA ?? '' }) })
    const modules = Object.values(bundle).flatMap((file) =>
      file.type === 'chunk' ? Object.entries(file.modules).filter(([, module]) => module.renderedLength > 0).map(([id]) => relative(import.meta.dirname, id)) : [],
    )
    this.emitFile({ type: 'asset', fileName: 'page-files.json', source: JSON.stringify(pageFiles(app, bundle)) })
    writeFileSync(`${import.meta.dirname}/dist-${app}.modules.json`, JSON.stringify([...new Set(modules)].sort()))
  },
})
