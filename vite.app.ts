import { writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import type { Plugin } from 'vite'

// A page that asks its own address has nothing to open early.
const API_PRECONNECT = /\n\s*<link rel="preconnect" href="https:\/\/push-be[^>]*>/

export const appBuild = (app: string): Plugin => ({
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
    writeFileSync(`${import.meta.dirname}/dist-${app}.modules.json`, JSON.stringify([...new Set(modules)].sort()))
  },
})
