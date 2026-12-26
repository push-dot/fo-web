import type { Page } from '@playwright/test'

import { expect, test, type FakeServer } from '@web/testing/e2e/fake'

const RESTORED = '로그인이 끊기기 전에 쓰던 답장을 다시 불러왔어요. 보내 주세요.'

const reply = async (page: Page, fake: FakeServer) => {
  await fake.signIn('personal')
  await page.goto('/offers')
  await page.locator('.inbox-row').first().click()
  const box = page.getByRole('textbox', { name: '메시지' })
  await box.fill('검사 답장')
  return box
}

test('going back from a typed reply asks first and keeps it', async ({ page, fake }) => {
  const box = await reply(page, fake)
  await page.goBack()
  await page.getByRole('button', { name: '계속 쓰기' }).click()
  await expect(box).toHaveValue('검사 답장')
  await page.goBack()
  await page.getByRole('button', { name: '나가기' }).click()
  await expect(page).toHaveURL(/\/offers$/)
})

test('a reload with a typed reply warns, and a sent reply does not', async ({ page, fake }) => {
  const box = await reply(page, fake)
  const warns = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  expect(await warns()).toBe(true)
  await box.press('Enter')
  await expect(box).toHaveValue('')
  expect(await warns()).toBe(false)
  await page.goBack()
  await expect(page).toHaveURL(/\/offers$/)
})

test('a reply typed when the sign-in ran out is there after signing in', async ({ page, fake }) => {
  const box = await reply(page, fake)
  const address = page.url()
  const session = await page.evaluate(() => localStorage.getItem('push-web-session'))
  fake.fail('POST /me/offers/offer-1/messages', 401)
  fake.fail('POST /auth/refresh', 401)
  await box.press('Enter')
  await expect(page).toHaveURL(/\/login/)
  await page.evaluate((session) => {
    localStorage.removeItem('push-web-session-expired')
    localStorage.setItem('push-web-session', session!)
  }, session)
  await page.goto(address)
  await expect(box).toHaveValue('검사 답장')
  await expect(page.getByText(RESTORED)).toBeVisible()
})
