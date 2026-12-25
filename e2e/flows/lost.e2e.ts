import { expect, test } from '../fake'

test('a registration whose answer was half lost is finished by pressing again', async ({ page, fake }) => {
  await fake.signIn('employer')
  const company = await fake.read<Record<string, unknown>>('/companies/me')
  fake.answer('POST /companies/verify', () => company)
  await page.goto('/privacy')
  await page.locator('h1').first().waitFor()
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('push-web-session')!) as { user: { companyId: string | null } }
    session.user.companyId = null
    localStorage.setItem('push-web-session', JSON.stringify(session))
  })
  await page.goto('/employer/verify')
  await page.getByLabel('상호').fill('검사 상호')
  await page.getByLabel('사업자등록번호').fill('0000000000')
  await page.getByLabel('대표자').fill('검사 대표')
  await page.getByLabel('개업').fill('20200101')

  fake.fail('GET /auth/me', 'offline')
  const submit = page.locator('form button[type=submit]')
  await submit.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await submit.click()
  await expect(submit).toHaveCount(0)
  expect(fake.of('POST /companies/verify')).toHaveLength(1)
})
