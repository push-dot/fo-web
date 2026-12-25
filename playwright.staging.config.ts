import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e/staging',
  testMatch: '*.staging.ts',
  workers: 1,
  retries: 0,
  timeout: 150_000,
  globalTimeout: 170_000,
  expect: { timeout: 15_000 },
  reporter: process.env.PUSH_STAGING_DEBUG ? [['./e2e/staging/step-reporter.ts'], ['list']] : './e2e/staging/step-reporter.ts',
  preserveOutput: 'never',
  outputDir: 'test-results/staging',
  use: { actionTimeout: 15_000, navigationTimeout: 20_000, trace: 'off', screenshot: 'off', video: 'off' },
})
