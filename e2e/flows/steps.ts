import type { Locator, Page } from '@playwright/test'
import { expect, SENTENCE, type Fault, type FakeServer } from '@web/testing/e2e/fake'

export const WIDE = { viewport: { width: 1280, height: 900 } }
export const NARROW = { viewport: { width: 390, height: 844 } }

export const PHOTO = {
  name: 'face.png',
  mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
}

export const chooseFile = async (page: Page, opener: Locator, file: typeof PHOTO) => {
  const chooser = page.waitForEvent('filechooser')
  await opener.click()
  await (await chooser).setFiles(file)
}

export const failsOnceThenSends = async (
  page: Page,
  fake: FakeServer,
  { key, button, retry = button, fault, says = SENTENCE, kept = [] }: { key: string; button: Locator; retry?: Pick<Locator, 'click'>; fault: Fault; says?: string; kept?: [Locator, string][] },
) => {
  fake.fail(key, fault)
  const release = fake.hold(key)
  await button.dblclick()
  await expect.poll(() => fake.of(key).length).toBe(1)
  release()
  await expect(page.getByText(says).first()).toBeVisible()
  expect(fake.of(key)).toHaveLength(1)
  for (const [field, value] of kept) await expect(field).toHaveValue(value)
  await retry.click()
  await expect.poll(() => fake.of(key).length).toBe(2)
  expect(fake.of(key)[1]!.body).toEqual(fake.of(key)[0]!.body)
}
