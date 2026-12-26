import type { Page } from '@playwright/test'
import { expect, test, type FakeServer } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

test.use(NARROW)

const unconfirmed = '연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.'
const lostWithNoRead = async (page: Page, fake: FakeServer, write: string, read: string, press: () => Promise<void>) => {
  await page.waitForLoadState('networkidle')
  fake.fail(write, 'offline')
  for (let i = 0; i < 4; i++) fake.fail(read, 'offline')
  await press()
  await expect(page.getByText(unconfirmed).first()).toBeVisible()
}

test('a setting with no answer and no reading is unconfirmed', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/settings')
  const first = page.getByRole('switch').first()
  await lostWithNoRead(page, fake, 'PATCH /me/settings', 'GET /me/settings', () => first.click())
})

test('a consent switch with no answer and no reading is unconfirmed', async ({ page, fake }) => {
  await fake.signIn('personal')
  const consent = await fake.read<Record<string, unknown>>('/me/consents')
  fake.answer('GET /me/consents', () => ({ ...consent, referenceData: true }))
  await page.goto('/settings')
  const reference = page.getByRole('switch', { name: /참고/ })
  await lostWithNoRead(page, fake, 'PUT /me/consents', 'GET /me/consents', () => reference.click())
})

test('turning AI transfer off with no answer and no reading is unconfirmed', async ({ page, fake }) => {
  await fake.signIn('personal')
  const consent = await fake.read<Record<string, unknown>>('/me/consents')
  fake.answer('GET /me/consents', () => ({ ...consent, aiTransfer: { at: '2026-12-01T00:00:00.000Z', version: '1' } }))
  await page.goto('/settings')
  await page.getByRole('switch', { name: /국외|AI/ }).first().click()
  const confirm = page.getByRole('dialog').getByRole('button').last()
  await lostWithNoRead(page, fake, 'PUT /me/consents', 'GET /me/consents', () => confirm.click())
})
