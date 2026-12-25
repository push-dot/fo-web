import { expect, test } from '@web/testing/e2e/fake'
import { violationsOf } from '@web/testing/e2e/axe'
import { HOME_BUTTON, NOT_FOUND_TITLE, PUBLIC_PATHS } from '@web/testing/e2e/constants'

test('not-found screen leads back home', async ({ page }) => {
  await page.goto('/no-such-page')
  await expect(page.getByText(NOT_FOUND_TITLE)).toBeVisible()
  await page.getByRole('button', { name: HOME_BUTTON }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('main')).toBeVisible()
})

for (const path of PUBLIC_PATHS) {
  test(`no axe violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.getByRole('main').waitFor()
    expect(await violationsOf(page)).toEqual([])
  })
}

test('1.4 address stays closed until the server publishes it', async ({ page }) => {
  await page.goto('/terms/1.4')
  await expect(page.getByText(NOT_FOUND_TITLE)).toBeVisible()
})
