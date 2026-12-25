import { expect, test } from '@web/testing/e2e/fake'

test('the posting list address opens the jobs page in place of itself', async ({ page }) => {
  await page.goto('/')
  await page.goto('/postings?q=a')
  await expect(page).toHaveURL(/\/jobs\?q=a$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
})
