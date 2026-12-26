import { expect, test } from '@web/testing/e2e/fake'

const PREVIEW = { email: 'jiho.han@moapay.kr', companyName: '모아페이', inviterName: '이민아', inviterRole: 'ADMIN', expiresAt: '2099-01-01T00:00:00.000Z' }

test('an invited person signs up, and a lost answer is sent again with the same key', async ({ page, fake }) => {
  fake.answer('GET /companies/invites/tok', () => PREVIEW)
  fake.fail('POST /auth/email/signup/invite', 'lost')
  fake.answer('GET /legal', () => ({ version: '1.4', effectiveOn: '2027-01-24', previous: null }))
  const loadLegal = fake.hold('GET /legal')
  await page.goto('/invites/tok')
  await page.getByLabel('이름').fill('한지호')
  await page.getByLabel('비밀번호', { exact: true }).fill('abcd1234')
  await page.getByText('동의해요').click()
  const join = page.getByRole('button', { name: '가입하고 수락하기' })
  await join.click()
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('가입하지 못했어요')
  await expect(page.getByLabel('이름')).toHaveValue('한지호')
  loadLegal()
  await expect(page.getByRole('link', { name: '이용약관 보기' })).toBeVisible()
  await page.waitForResponse((response) => response.url().endsWith('/legal'), { timeout: 5000 }).catch(() => undefined)
  await join.click()
  await expect(page).not.toHaveURL(/invites/)
  const sent = fake.of('POST /auth/email/signup/invite')
  expect(sent).toHaveLength(2)
  expect(sent[1]!.key).toBe(sent[0]!.key)
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('abcd1234')
})
