import { plugin, web } from '@push/eslint-config'
import { layers, wherever } from './lint/boundaries.js'

const SOURCE = 'src/**/*.{ts,tsx}'
const MOVED = ['worker/**/*.ts', 'apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}']

const MOVED_TESTS = ['apps/**/*.test.{ts,tsx}', 'packages/**/*.test.{ts,tsx}']

const everywhere = (config) => {
  const files = config.files?.includes(SOURCE) ? { files: [...config.files, ...MOVED] } : {}
  const ignores = config.ignores?.includes('src/**/*.test.{ts,tsx}') ? { ignores: [...config.ignores, ...MOVED_TESTS] } : {}
  const widened = { ...config, ...files, ...ignores }
  return widened.plugins?.['coding-hooks'] ? { ...widened, plugins: { ...widened.plugins, 'coding-hooks': wherever(plugin) } } : widened
}

export default [
  { ignores: ['dist/**', 'dist-ssr/**', 'dist-company/**', 'dist-personal/**', 'public/first-view.js', 'packages/core/generated/**'] },
  ...web({
    uiFiles: ['src/pages/**', 'src/features/*/components/**', 'src/shared/ui/**', 'apps/*/pages/**', 'packages/pages/**', 'packages/features/*/components/**', 'packages/ui/*.{ts,tsx}', 'packages/ui/!(a2ui)/**'],
    infraModules: ['@push/api-client'],
    openFiles: ['src/shared/api/mock/**', 'src/shared/api/*.test.ts', 'packages/testing/**', 'packages/core/api/*.test.ts'],
    open: ['constants', 'utils/'],
  })
    .map(everywhere)
    .map((config) => (config.rules?.['coding-hooks/no-infra-in-ui'] ? { ...config, ignores: [...(config.ignores ?? []), ...MOVED_TESTS] } : config)),
  { files: [SOURCE, ...MOVED], plugins: { web: { rules: { layers } } }, rules: { 'web/layers': 'error' } },
]
