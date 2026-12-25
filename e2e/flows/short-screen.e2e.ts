import type { Page } from '@playwright/test'

import type { PostingDetail } from '@push/api-client'
import { expect, type FakeServer, test } from '@web/testing/e2e/fake'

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

test.describe('a phone held sideways', () => {
  test.use({ viewport: { width: 844, height: 390 } })

  test('keeps only the apply bar on a posting', async ({ page, fake }) => {
    await openPosting(page, fake)
    const bar = await page.locator('.bottom-bar').boundingBox()
    expect(await covered(page)).toBe(bar!.height)
    await expect(page.locator('.job-aside')).toHaveCSS('position', 'static')
  })

  test('lets the header and the tab bar scroll away with the list', async ({ page }) => {
    await page.goto('/jobs')
    await expect(page.locator('.mtab')).toBeAttached()
    expect(await covered(page)).toBe(0)
  })
})

test.describe('a small phone held upright', () => {
  test.use({ viewport: { width: 320, height: 568 } })

  test('keeps the header and the apply bar in place', async ({ page, fake }) => {
    await openPosting(page, fake)
    await expect(page.locator('.hd')).toHaveCSS('position', 'sticky')
    await expect(page.locator('.bottom-bar')).toHaveCSS('position', 'fixed')
  })
})

test.describe('the room left above an open keyboard', () => {
  test.use({ viewport: { width: 360, height: 300 } })

  test('nothing lies over the field being typed in', async ({ page, fake }) => {
    await fake.signIn('employer')
    await page.goto('/employer/postings/new')
    await expect(page.locator('.editor-bar')).toBeAttached()
    const fields = page.locator('main textarea, main input:not([type=checkbox]):not([type=radio]):not([type=file])')
    expect(await fields.count()).toBeGreaterThan(2)
    for (const field of await fields.all()) {
      if (!(await field.isVisible())) continue
      await field.focus()
      await field.evaluate((element) => element.scrollIntoView({ block: 'nearest' }))
      expect(
        await field.evaluate((element) => {
          const box = element.getBoundingClientRect()
          return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + Math.min(box.height, 40) / 2))
        }),
      ).toBe(true)
    }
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

test('a printed legal page leaves out its tab row', async ({ page }) => {
  await page.goto('/terms')
  await expect(page.locator('.legal .tabs')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.legal .tabs')).toBeHidden()
  await expect(page.locator('.legal h1')).toBeVisible()
})
