import { expect, test } from '@web/testing/e2e/fake'

test('recent searches leave every open tab at sign-out', async ({ page, context, fake }) => {
  await fake.signIn('personal')
  await page.goto('/search')
  await page.evaluate(() => localStorage.setItem('push-recent-searches', '["가상검색어"]'))
  await page.reload()
  await expect(page.getByText('가상검색어')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: /계정 메뉴/ }).click()
  await other.getByRole('menuitem', { name: '로그아웃' }).click()
  await expect(page.getByText('가상검색어')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('push-recent-searches'))).toBeNull()
})
