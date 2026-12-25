import { defineConfig } from '@playwright/test'
import { BASE_URL, BROWSER_AGENT } from './constants'

export default defineConfig({
  testDir: '.',
  testMatch: '*.live.ts',
  outputDir: '../test-results/live',
  fullyParallel: true,
  workers: 4,
  retries: 1,
  timeout: 20_000,
  globalTimeout: 175_000,
  globalSetup: './wait-for-release.ts',
  reporter: [['list'], ['./summary-reporter.ts']],
  use: { baseURL: BASE_URL, userAgent: BROWSER_AGENT, locale: 'ko-KR', serviceWorkers: 'block' },
})
