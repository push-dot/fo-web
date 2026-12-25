import { expect, test } from '@web/testing/e2e/fake'
import { APP_STORE_URL } from '@web/core/config/app-store'
import { violationsOf } from '@web/testing/e2e/axe'

const WIDTHS = [375, 768, 1440] as const

const APP_STORE_LIVE = process.env.VITE_APP_STORE_LIVE === '1'

const SECTIONS = ['이런 일을 맡길 수 있어요', '이렇게 써요', '플랜', '자주 묻는 질문'] as const

test('landing has no axe violations in dark mode', async ({ page }) => {
  await page.goto('/?theme=dark')
  await page.getByRole('main').waitFor()
  expect(await violationsOf(page)).toEqual([])
})

for (const width of WIDTHS) {
  test(`landing fits ${width}px without horizontal scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Push Bot' })).toBeVisible()
    for (const name of SECTIONS) {
      await expect(page.getByRole('heading', { level: 2, name })).toHaveCount(1)
    }
    const store = page.getByRole('link', { name: 'App Store에서 받기' })
    const pending = page.getByText('App Store 출시 뒤에 설치할 수 있어요.', { exact: true })
    if (APP_STORE_LIVE) {
      await expect(store).toHaveCount(2)
      for (const link of [store.nth(0), store.nth(1)]) {
        await expect(link).toBeVisible()
        await expect(link).toHaveAttribute('href', APP_STORE_URL)
      }
      await expect(pending).toHaveCount(0)
    } else {
      await expect(store).toHaveCount(0)
      await expect(pending).toHaveCount(2)
      await expect(pending.nth(0)).toBeVisible()
      await expect(pending.nth(1)).toBeVisible()
    }
    await page.locator('footer').scrollIntoViewIfNeeded()
    await expect(page.getByRole('heading', { level: 2, name: '자주 묻는 질문' })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
