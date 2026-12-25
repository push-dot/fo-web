import { expect, test } from '@playwright/test'

// The combined Worker is the way back: it has to draw the start page and sign-in.
for (const path of ['/', '/login']) {
  test(`${path} is drawn without a script error`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', (route) => (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort()))
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page.locator('h1'), 'not exactly one h1').toHaveCount(1)
    expect(errors, `script error: ${errors[0]?.slice(0, 160)}`).toEqual([])
  })
}
