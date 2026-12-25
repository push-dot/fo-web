import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'
import type { FakeServer } from '@web/testing/e2e/fake'

const ID = '11111111-1111-4111-8111-111111111111'

const posting = async (fake: FakeServer) => {
  const listed = await fake.read<{ company: string }>('/postings/p2')
  fake.answer(`GET /postings/${ID}`, () => ({ ...listed, id: ID }))
  return listed
}

test.describe('a page the app opens in the browser', () => {
  test.use(NARROW)

  test('the list of postings shows after a sign-in that had run out', async ({ page, fake }) => {
    await fake.signIn('personal')
    fake.fail('GET /postings', 401)
    fake.fail('POST /auth/refresh', 401)
    await page.goto('/jobs')
    await expect(page.locator('.job-grid > *').first()).toBeVisible()
  })

  test('a posting comes back after signing in from it', async ({ page, fake }) => {
    await posting(fake)
    await page.goto(`/postings/${ID}`)
    await page.getByRole('button', { name: '북마크' }).filter({ visible: true }).first().click()
    await page.getByRole('button', { name: '휴대폰 번호로 시작하기' }).click()
    await page.getByRole('textbox', { name: '휴대폰 번호' }).fill('01012345678')
    await page.getByRole('button', { name: '인증번호 받기' }).click()
    await page.getByRole('textbox', { name: '인증번호 6자리' }).fill('123456')
    await page.getByRole('button', { name: '확인', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/postings/${ID}$`))
  })

  for (const name of ['로그인', '회원가입']) {
    test(`the header ${name} link comes back to the posting after signing in`, async ({ page, fake }) => {
      await posting(fake)
      await page.goto(`/postings/${ID}?from=app`)
      await page.getByRole('banner').getByRole('link', { name, exact: true }).click()
      await page.getByRole('button', { name: '휴대폰 번호로 시작하기' }).click()
      await page.getByRole('textbox', { name: '휴대폰 번호' }).fill('01012345678')
      await page.getByRole('button', { name: '인증번호 받기' }).click()
      await page.getByRole('textbox', { name: '인증번호 6자리' }).fill('123456')
      await page.getByRole('button', { name: '확인', exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`/postings/${ID}\\?from=app$`))
    })
  }

  test('a 1.4 legal page that lost the connection shows itself once it is back', async ({ page, context, fake }) => {
    fake.answer('GET /legal', () => ({ version: '1.4', effectiveOn: '2027-02-20', previous: null }))
    fake.fail('GET /legal', 'offline')
    await page.goto('/terms/1.4')
    await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible()
    await context.setOffline(true)
    await context.setOffline(false)
    await expect(page.getByRole('article')).toContainText('버전 1.4')
  })

  test('a posting cut off while loading says so and shows when tried again', async ({ page, fake }) => {
    const { company } = await posting(fake)
    for (let at = 0; at < 8; at += 1) fake.fail(`GET /postings/${ID}`, 'offline')
    await page.goto(`/postings/${ID}`)
    const retry = page.getByRole('button', { name: '다시 시도' })
    await expect(retry).toBeVisible({ timeout: 15_000 })
    fake.restore(`GET /postings/${ID}`)
    await retry.click()
    await expect(page.getByRole('main').getByText(company).first()).toBeVisible()
  })
})
