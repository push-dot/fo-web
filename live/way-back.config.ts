import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig(base, { testMatch: 'way-back.live.ts' })
