import { expect, test } from '@web/testing/e2e/fake'

test.describe('high contrast', () => {
  test.use({ forcedColors: 'active' })

  test('the chosen option and the text fields keep an edge', async ({ page }) => {
    await page.goto('/signup')
    await expect(page.locator('[aria-pressed="true"]').first()).toHaveCSS('outline-style', 'solid')
    await expect(page.locator('[aria-pressed="false"]').first()).toHaveCSS('outline-style', 'none')
    await page.goto('/signup?accountType=EMPLOYER')
    await expect(page.locator('form input:not([type=checkbox])').first()).toHaveCSS('border-top-style', 'solid')
  })
})
