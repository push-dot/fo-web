import { expect, test } from '@web/testing/e2e/fake'

test('reading text follows the text size of the browser', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await page.goto('/support')
  const text = page.locator('.legal .b2').first()
  await expect(text).toHaveCSS('font-size', '15px')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Page.enable')
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } })
  await expect(text).toHaveCSS('font-size', '30px')
  await expect(text).toHaveCSS('line-height', '44px')
})

test('a posting inside the app keeps the size of its reading text', async ({ page, fake }) => {
  await page.addInitScript(() => Object.assign(window, { ReactNativeWebView: { postMessage: () => undefined }, __PUSH__: { token: null } }))
  const [posting] = await fake.read<{ id: string }[]>('/postings')
  await page.goto(`/postings/${posting!.id}`)
  const text = page.locator('.posting-wv .section li').first()
  await expect(text).toHaveCSS('font-size', '15px')
  await expect(text).toHaveCSS('line-height', '22px')
})

test('a heading grows with the text under it and a long title stays in the page', async ({ page, browserName, fake }) => {
  test.skip(browserName !== 'chromium')
  const [posting] = await fake.read<{ id: string }[]>('/postings')
  const full = await fake.read<Record<string, unknown>>(`/postings/${posting!.id}`)
  const id = '11111111-2222-4333-8444-555555555555'
  fake.answer(`GET /postings/${id}`, () => ({ ...full, id, title: '초대규모분산결제정산플랫폼백엔드소프트웨어엔지니어' }))
  await page.setViewportSize({ width: 320, height: 844 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Page.enable')
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } })
  await page.goto(`/postings/${id}`)
  await expect(page.locator('.section > ul li').first()).toHaveCSS('font-size', '32px')
  await expect(page.locator('.section > h2').first()).toHaveCSS('font-size', '34px')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '52px')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
})
