import { expect, test } from '@web/testing/e2e/fake'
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

test('a gateway the page Worker cannot reach is offered to be tried again', async ({ page, fake }) => {
  await fake.signIn('personal')
  let down = true
  await page.route('**/api/v1/postings**', (route) => (down ? route.fulfill({ status: 502, headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } }) : route.fallback()))
  await page.goto('/jobs')
  const again = page.locator('main').getByRole('button', { name: /다시/ }).first()
  await expect(again).toBeVisible()
  down = false
  await again.click()
  await expect(again).toHaveCount(0)
})

test('a logo the server refuses as no picture is not to be tried again later', async ({ page, fake }) => {
  await fake.signIn('employer')
  await page.goto('/me')
  fake.fail('POST /uploads/images', 400)
  await page.locator('input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('x') })
  await expect(page.getByText('JPG, PNG, WebP 사진만 올릴 수 있어요.').first()).toBeVisible()
})

test('typed words kept on a page that is gone stand above the buttons', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/offers/offer-1')
  await page.getByRole('textbox', { name: '메시지' }).fill('검사 메시지')
  for (const key of ['POST /me/offers/offer-1/messages', 'GET /me/offers/offer-1', 'GET /me/offers/offer-1']) fake.fail(key, 404)
  await page.getByRole('textbox', { name: '메시지' }).press('Enter')
  const box = (await page.getByRole('textbox', { name: '쓰던 글' }).boundingBox())!
  const back = (await page.getByRole('button', { name: '제안 목록으로 가기' }).boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(back.y)
})

test('a second refused file and a closed refusal leave the page standing', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?tab=documents')
  const file = page.locator('input[type=file]')
  for (const name of ['첫째.txt', '둘째.txt']) await file.setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from('x') })
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('둘째')
  await page.getByRole('alert').getByRole('button', { name: '닫기' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0)
  await expect(file).toHaveCount(1)
})
