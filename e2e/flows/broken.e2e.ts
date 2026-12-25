import { expect, test } from '../fake'
import { NARROW } from './steps'

test.use(NARROW)

test('a list that fails is not an empty list', async ({ page, fake }) => {
  await fake.signIn('personal')
  fake.fail('GET /me/links', 500)
  fake.fail('GET /me/links', 500)
  await page.goto('/me?tab=links')
  await expect(page.getByRole('button', { name: /다시/ })).toBeVisible()
  await page.getByRole('button', { name: /다시/ }).click()
  await expect(page.getByRole('button', { name: 'seojun-kim 더 보기' })).toBeVisible()
})

test('jobs with no network say so and not that there are none', async ({ page, fake }) => {
  await page.goto('/jobs')
  await expect(page.getByText(/^공고 [1-9]/)).toBeVisible()
  fake.fail('GET /postings', 'offline')
  fake.fail('GET /postings', 'offline')
  await page.context().setOffline(true)
  await page.getByRole('button', { name: '최신순' }).click()
  await page.getByRole('menuitemradio').last().click()
  await expect(page.getByRole('button', { name: /다시/ })).toBeVisible()
  await expect(page.getByText('공고 0개')).toHaveCount(0)
})

test('a page file that is missing is said, not a blank page', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.route('**/assets/settings-page-*.js', (route) => route.abort())
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: '페이지를 불러오지 못했어요' })).toBeVisible()
})
