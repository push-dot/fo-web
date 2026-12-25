import type { Locator } from '@playwright/test'
import { expect, test } from '@web/testing/e2e/fake'

const twice = (control: Locator) =>
  control.evaluate((element: HTMLElement) => {
    element.click()
    element.click()
  })

test('two presses in one moment send a message once', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/offers/offer-1')
  await page.getByRole('textbox', { name: '메시지' }).fill('검사 메시지')
  await twice(page.getByRole('button', { name: '보내기' }))
  await expect(page.getByRole('textbox', { name: '메시지' })).toHaveValue('')
  expect(fake.of('POST /me/offers/offer-1/messages')).toHaveLength(1)
})

test('two presses in one moment send an invitation again once', async ({ page, fake }) => {
  await fake.signIn('employer')
  const invite = { id: 'invite-1', email: 'delivered+one@resend.dev', expiresAt: '2027-01-01T00:00:00.000Z' }
  fake.answer('GET /companies/me/invites', () => [invite])
  fake.answer('POST /companies/me/invites/invite-1/resend', () => invite)
  await page.goto('/employer/members')
  await twice(page.getByRole('button', { name: '초대 다시 보내기' }))
  await expect(page.getByRole('status').filter({ hasText: '다시' })).toBeVisible()
  expect(fake.sent.filter((item) => item.method === 'POST' && item.path.endsWith('/resend'))).toHaveLength(1)
})

test('two presses in one moment close a posting once', async ({ page, fake }) => {
  await fake.signIn('employer')
  await page.goto('/employer/postings')
  await page.getByRole('main').getByRole('button', { name: '더 보기' }).filter({ visible: true }).first().click()
  await page.getByRole('menuitem', { name: /마감/ }).click()
  await twice(page.getByRole('dialog').getByRole('button', { name: /마감/ }))
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(fake.sent.filter((item) => item.method === 'POST' && item.path.endsWith('/close'))).toHaveLength(1)
})
