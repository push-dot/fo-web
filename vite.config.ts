import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ isSsrBuild }) => ({ publicDir: isSsrBuild ? false : 'public', ssr: isSsrBuild ? { noExternal: true, target: 'webworker' as const } : undefined, plugins: [react({ babel: { plugins: ['babel-plugin-react-compiler'] } })], test: { css: { include: [/\.css\?raw$/] } } }))
