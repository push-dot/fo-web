import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { appBuild } from './vite.app'

const alias = [
  { find: /^@web\/app-(company|personal)\//, replacement: `${import.meta.dirname}/apps/$1/` },
  { find: /^@web\//, replacement: `${import.meta.dirname}/packages/` },
]

const APPS = ['company', 'personal']

export default defineConfig(({ isSsrBuild, mode }) => ({
  build: APPS.includes(mode) ? { outDir: `dist-${mode}` } : undefined,
  resolve: { alias }, publicDir: isSsrBuild ? false : 'public', ssr: isSsrBuild ? { noExternal: true, target: 'webworker' as const } : undefined, plugins: [...(APPS.includes(mode) ? [appBuild(mode)] : []), react({ babel: { plugins: ['babel-plugin-react-compiler'] } })], test: { css: { include: [/\.css\?raw$/] } } }))
