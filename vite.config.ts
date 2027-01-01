import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { defineConfig } from 'vitest/config'
import { appBuild } from './vite.app'

const alias = [
  { find: /^@web\/app-(company|personal)\//, replacement: `${import.meta.dirname}/apps/$1/` },
  { find: /^@web\//, replacement: `${import.meta.dirname}/packages/` },
]

// react-router exports only its development build, so every page would download the warnings too.
const fromRouterDom = createRequire(createRequire(import.meta.url).resolve('react-router-dom'))
const routerDist = `${dirname(fromRouterDom.resolve('react-router/package.json'))}/dist/production`
const productionRouter = [
  { find: /^react-router$/, replacement: `${routerDist}/index.mjs` },
  { find: /^react-router\/dom$/, replacement: `${routerDist}/dom-export.mjs` },
]

const APPS = ['company', 'personal']

export default defineConfig(({ command, isSsrBuild, mode }) => ({
  build: APPS.includes(mode) ? { outDir: `dist-${mode}` } : undefined,
  resolve: { alias: command === 'build' ? [...alias, ...productionRouter] : alias }, publicDir: isSsrBuild ? false : 'public', ssr: isSsrBuild ? { noExternal: true, target: 'webworker' as const } : undefined, plugins: [...(APPS.includes(mode) ? [appBuild(mode as 'company' | 'personal')] : []), react({ babel: { plugins: ['babel-plugin-react-compiler'] } })], test: { css: { include: [/\.css\?raw$/] } } }))
