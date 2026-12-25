import type { Page } from '@playwright/test'

import { expect, test, type FakeServer } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

const ID = '11111111-1111-4111-8111-111111111111'
const OLD = '이전 계정만 보는 제목'
const NEW = '누구나 보는 제목'
const SESSION = 'push-web-session'

const posting = async (fake: FakeServer) => {
  const listed = await fake.read<Record<string, unknown>>('/postings/p2')
  const state = { title: OLD }
  fake.answer(`GET /postings/${ID}`, () => ({ ...listed, id: ID, title: state.title }))
  return state
}

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

const watchForOld = (page: Page) =>
  page.evaluate(([key, mark]) => {
    const before = localStorage.getItem(key!)
    const seen = window as Window & { oldShown?: boolean }
    seen.oldShown = false
    new MutationObserver(() => {
      if (localStorage.getItem(key!) !== before && document.body.innerText.includes(mark!)) seen.oldShown = true
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
  }, [SESSION, OLD])

const oldShown = (page: Page) => page.evaluate(() => (window as Window & { oldShown?: boolean }).oldShown)

const stored = (page: Page) => page.evaluate(() => JSON.stringify(localStorage))

test.use(NARROW)

test('signing out by the button leaves nothing of the account in this tab or a second one', async ({ page, context, fake }) => {
  const shown = await posting(fake)
  await fake.signIn('personal')
  await page.goto(`/postings/${ID}`)
  await expect(heading(page, OLD)).toBeVisible()
  const second = await context.newPage()
  await second.goto(`/postings/${ID}`)
  await expect(heading(second, OLD)).toBeVisible()
  await watchForOld(second)
  await page.goto('/settings')
  await watchForOld(page)
  shown.title = NEW
  await page.getByRole('button', { name: '로그아웃' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '로그아웃' }).click()
  await expect(heading(second, NEW)).toBeVisible()
  await expect(page).not.toHaveURL(/settings/)
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await page.goto(`/postings/${ID}`)
  await expect(heading(page, NEW)).toBeVisible()
  expect(await oldShown(second)).toBe(false)
  expect(await stored(page)).not.toContain(OLD)
})

test('another account signing in from a second tab replaces what both tabs show', async ({ page, context, fake }) => {
  const shown = await posting(fake)
  await fake.signIn('personal')
  await page.goto(`/postings/${ID}`)
  await expect(heading(page, OLD)).toBeVisible()
  const second = await context.newPage()
  await second.goto('/support')
  await watchForOld(page)
  shown.title = NEW
  await second.evaluate(([key, value]) => localStorage.setItem(key!, value!), [SESSION, fake.sessionText('employer').replace('"u1"', '"u2"')])
  await expect(heading(page, NEW)).toBeVisible()
  expect(await oldShown(page)).toBe(false)
  expect(await stored(page)).not.toContain(OLD)
})
