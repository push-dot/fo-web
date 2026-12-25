import type { Page } from '@playwright/test'

import type { PostingDetail } from '@push/api-client'
import { expect, type FakeServer, test } from '../fake'

const covered = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.hd, .mtab, .bottom-bar')]
      .filter((bar) => ['fixed', 'sticky'].includes(getComputedStyle(bar).position))
      .reduce((sum, bar) => sum + bar.getBoundingClientRect().height, 0),
  )

const openPosting = async (page: Page, fake: FakeServer) => {
  const id = '0b6f7c1e-5a0d-4c59-9a57-2f1f0c1a9b11'
  const listed = await fake.read<PostingDetail>('/postings/p2')
  fake.answer(`GET /postings/${id}`, () => ({ ...listed, id }))
  await page.goto(`/postings/${id}`)
  await expect(page.locator('.job-bar')).toBeAttached()
}

test.describe('a short screen, as at 400% zoom', () => {
  test.use({ viewport: { width: 320, height: 225 } })

  test('the bars scroll away and leave the posting editor usable', async ({ page, fake }) => {
    await fake.signIn('employer')
    await page.goto('/employer/postings/new')
    await expect(page.locator('.editor-bar')).toBeAttached()
    expect(await covered(page)).toBe(0)
  })

  test('the apply bar scrolls away with them', async ({ page, fake }) => {
    await openPosting(page, fake)
    expect(await covered(page)).toBe(0)
  })
})

test.describe('a printed posting', () => {
  test('leaves out the bars and their buttons', async ({ page, fake }) => {
    await page.setViewportSize({ width: 794, height: 1123 })
    await openPosting(page, fake)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.job-bar')).toBeHidden()
  })
})
