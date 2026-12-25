import { web } from '@push/eslint-config'

const SOURCE = 'src/**/*.{ts,tsx}'
const WORKER = 'worker/**/*.ts'

const withWorker = (config) => (config.files?.includes(SOURCE) ? { ...config, files: [...config.files, WORKER] } : config)

export default [
  { ignores: ['dist/**', 'dist-ssr/**', 'public/first-view.js'] },
  ...web({
    uiFiles: ['src/pages/**', 'src/features/*/components/**', 'src/shared/ui/**'],
    infraModules: ['@push/api-client'],
    openFiles: ['src/shared/api/mock/**', 'src/shared/api/*.test.ts'],
    open: ['constants', 'utils/'],
  }).map(withWorker),
]
