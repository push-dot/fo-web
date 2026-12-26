import { expect, test } from '@web/testing/e2e/fake'

const fill = async (page: import('@playwright/test').Page) => {
  await page.goto('/auth/verify?token=abc')
  await page.getByLabel('비밀번호', { exact: true }).fill('abcd1234!x')
  await page.getByLabel('비밀번호 확인').fill('abcd1234!x')
  await page.getByRole('button', { name: /만들|설정|저장|시작/ }).first().click()
}

test('an old sign-up link asks before it replaces another account', async ({ page, fake }) => {
  await fake.signIn('personal')
  fake.answer('POST /auth/email/verify', () => ({}))
  await fill(page)
  const dialog = page.getByRole('dialog', { name: '다른 계정으로 로그인돼 있어요' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('로그아웃돼요')
  expect(fake.of('POST /auth/email/verify')).toHaveLength(0)
  await dialog.getByRole('button', { name: '지금 계정 유지하기' }).click()
  await expect(page).toHaveURL('/')
  expect(fake.of('POST /auth/email/verify')).toHaveLength(0)
  expect(await page.evaluate(() => localStorage.getItem('push-web-session'))).not.toBeNull()
})

test('agreeing signs the old account out and the new one in', async ({ page, fake }) => {
  await fake.signIn('personal')
  await fill(page)
  const old = JSON.parse((await page.evaluate(() => localStorage.getItem('push-web-session')))!) as { user: object }
  fake.answer('POST /auth/email/verify', () => ({ accessToken: 'new-access', refreshToken: 'new-refresh', user: { ...old.user, id: 'new-user' } }))
  await page.getByRole('button', { name: '로그아웃하고 계속' }).click()
  await expect.poll(() => fake.of('POST /auth/logout').length).toBe(1)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('push-web-session'))).toContain('new-user')
})

for (const [name, fault] of [['a refused link', 422], ['a lost connection', 'offline']] as const) {
  test(`${name} leaves the first account signed in`, async ({ page, fake }) => {
    await fake.signIn('personal')
    fake.fail('POST /auth/email/verify', fault)
    await fill(page)
    const before = await page.evaluate(() => localStorage.getItem('push-web-session'))
    await page.getByRole('button', { name: '로그아웃하고 계속' }).click()
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText('비밀번호를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
    expect(await page.evaluate(() => localStorage.getItem('push-web-session'))).toBe(before)
    expect(fake.of('POST /auth/logout')).toHaveLength(0)
  })
}
