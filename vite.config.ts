import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const alias = [
  { find: /^@web\/app-(company|personal)\//, replacement: `${import.meta.dirname}/apps/$1/` },
  { find: /^@web\//, replacement: `${import.meta.dirname}/packages/` },
]

export default defineConfig(({ isSsrBuild }) => ({
  resolve: { alias }, publicDir: isSsrBuild ? false : 'public', ssr: isSsrBuild ? { noExternal: true, target: 'webworker' as const } : undefined, plugins: [react({ babel: { plugins: ['babel-plugin-react-compiler'] } })], test: { css: { include: [/\.css\?raw$/] } } }))
