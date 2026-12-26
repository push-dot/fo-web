import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

test.use(NARROW)

test('a notice goes into a live region that was in the page before it', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [post] = await fake.read<{ id: string }[]>('/posts')
  await page.goto(`/posts/${post!.id}`)
  const live = async () => (await page.locator('body').ariaSnapshot()).split('\n').filter((line) => /- (status|alert)/.test(line)).map((line) => line.trim())
  await page.getByRole('button', { name: '더 보기', exact: true }).waitFor()
  expect(await live()).toEqual(expect.arrayContaining(['- status', '- alert']))
  await page.getByRole('button', { name: '더 보기', exact: true }).click()
  await page.getByRole('menuitem', { name: '링크 복사' }).click()
  await expect(page.locator('.toast')).toBeVisible()
  const words = await page.locator('.toast-text').textContent()
  await expect(page.locator('[id^="notice-"] p')).toHaveText(words!)
  expect((await page.locator('body').ariaSnapshot()).split(words!)).toHaveLength(2)
})
