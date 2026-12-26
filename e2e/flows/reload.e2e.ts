import type { Page } from '@playwright/test'
import { expect, test, type FakeServer } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

test.use(NARROW)

// Comes back to the tab after the data went stale, with every read failing.
const reloadFails = async (page: Page, fake: FakeServer, answer: 500 | 403 | 404 | 'offline' = 500, spared = '') => {
  await page.waitForLoadState('networkidle')
  const reads = () => fake.sent.filter((sent) => sent.method === 'GET' && !sent.path.startsWith('/auth/'))
  const before = reads().length
  const paths = new Set(reads().map((sent) => `GET ${sent.path}`))
  paths.delete(spared)
  for (const key of paths) for (let i = 0; i < 8; i++) fake.fail(key, answer)
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
  await expect.poll(() => reads().length).toBeGreaterThan(before)
  // Each read is tried twice, the second time a second later.
  for (let i = 0; i < 3; i++) {
    await page.waitForLoadState('networkidle')
    await page.clock.runFor(2_000)
  }
  expect(reads().length - before).toBeGreaterThanOrEqual(2)
}

const SCREENS = [
  ['applications', '/me?tab=activity&chip=applications', '.my-apply-row'],
  ['saved postings', '/me?tab=activity&chip=bookmarks', '.my-bookmarks'],
  ['follows', '/me?tab=activity&chip=follows', '.my-rows'],
  ['profile', '/me', '.mp'],
  ['profile being edited', '/me?edit=1', '.mp-edit textarea'],
  ['documents', '/me?tab=documents', '.doc-head'],
  ['links', '/me?tab=links', '.link-bar'],
  ['search results', '/search?q=%EA%B0%9C%EB%B0%9C', '.search-list'],
] as const

for (const [name, path, content] of SCREENS) {
  test(`a failed reload keeps the ${name}`, async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.clock.install()
    await page.goto(path)
    const read = page.locator(content).first()
    await expect(read).toBeVisible()
    await reloadFails(page, fake)
    await expect(read).toBeVisible()
  })
}

const EMPLOYER = [
  ['members', '/employer/members', '.member-list', { 403: '담당자를 불러오지 못했어요.', 404: '담당자를 불러오지 못했어요.' }],
  ['applicant', '/employer/postings/job-1/applicants/app-3', '.resume', { 403: '지원 내용을 불러오지 못했어요', 404: '지원 내용을 불러오지 못했어요' }],
] as const

for (const [name, path, content, shown] of EMPLOYER) {
  const open = async (page: Page, fake: FakeServer) => {
    await fake.signIn('employer')
    await page.clock.install()
    await page.goto(path)
    await expect(page.locator(content).first()).toBeVisible()
  }

  for (const status of [403, 404] as const) {
    test(`a ${status} on reload takes the ${name} off the screen`, async ({ page, fake }) => {
      await open(page, fake)
      // A company that answers 404 is the removed member's notice, which covers every screen.
      await reloadFails(page, fake, status, status === 404 ? 'GET /companies/me' : '')
      await expect(page.getByText(shown[status])).toBeVisible()
      await expect(page.locator(content)).toHaveCount(0)
    })
  }

  test(`a lost connection on reload keeps the ${name}`, async ({ page, fake }) => {
    await open(page, fake)
    await reloadFails(page, fake, 'offline')
    await expect(page.locator(content).first()).toBeVisible()
  })
}

for (const [name, path, content, read] of [
  ['public post', '/posts/post-2', '.post-detail', 'GET /posts/post-2'],
  ['hub profile', '/profiles/u-haeun', '.browser-profile .pf-head', 'GET /profiles/u-haeun'],
  ['settings', '/settings', '.set-account', 'GET /me/settings'],
] as const) {
  for (const status of [403, 404] as const) {
    test(`a ${status} on reload takes the ${name} off the screen`, async ({ page, fake }) => {
      await fake.signIn('personal')
      await page.clock.install()
      await page.goto(path)
      await expect(page.locator(content)).toBeVisible()
      await reloadFails(page, fake, status)
      expect(fake.of(read).length).toBeGreaterThan(1)
      await expect(page.locator(content)).toHaveCount(0)
    })
  }
}
