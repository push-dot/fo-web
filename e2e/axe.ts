import { createRequire } from 'node:module'
import type { Page } from '@playwright/test'

const AXE_SOURCE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

export const violationsOf = async (page: Page) => {
  await page.addScriptTag({ path: AXE_SOURCE_PATH })
  return page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: { run: () => Promise<{ violations: { id: string }[] }> } }).axe.run()
    return violations.map((violation) => violation.id)
  })
}
