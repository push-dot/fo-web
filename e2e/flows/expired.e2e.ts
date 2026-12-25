import type { Page } from '@playwright/test'

import { expect, test, type FakeServer, type Persona } from '@web/testing/e2e/fake'

const ID = '11111111-1111-4111-8111-111111111111'

const OPEN_TO_ALL = ['/', '/search?q=백엔드', '/jobs', `/postings/${ID}`, '/terms', '/support']

const SIGNED_IN: [Persona, string[]][] = [
  ['personal', ['/profiles/u-haeun', '/social', '/posts/post-1', '/hub', '/offers', '/offers/offer-1', '/notifications', '/me', '/me?tab=documents', '/me?tab=activity&chip=calendar', '/settings', '/settings/blocked']],
  ['employer', ['/me?tab=company', '/employer/postings', '/employer/postings/new', '/employer/postings/job-1/edit', '/employer/postings/job-1/applicants', '/employer/chat', '/employer/chat/c-ref', '/employer/members', '/employer/plans']],
  ['employer-new', ['/employer/verify']],
]

const posting = async (fake: FakeServer) => {
  const listed = await fake.read<Record<string, unknown>>('/postings/p2')
  fake.answer(`GET /postings/${ID}`, () => ({ ...listed, id: ID }))
}

const settled = async (page: Page, fake: FakeServer) => {
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await expect.poll(() => fake.busy).toBe(0)
}

const shown = async (page: Page, fake: FakeServer) => {
  await settled(page, fake)
  return page.locator('main').innerText()
}

const stored = (page: Page, key: string) => page.evaluate((name) => sessionStorage.getItem(name), key)

const open = async (page: Page, fake: FakeServer, persona: Persona, address: string, when: 'before' | 'after') => {
  await fake.signIn(persona)
  await page.evaluate((session) => localStorage.setItem('push-web-session', session), fake.sessionText(persona))
  if (when === 'before') fake.expire()
  await page.goto(address)
  if (when === 'before') return
  await settled(page, fake)
  await page.clock.fastForward('01:00')
  fake.expire()
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
}

for (const when of ['before', 'after'] as const) {
  const says = when === 'before' ? 'before the page opens' : 'while the page is open'

  test(`a sign-in that runs out ${says} leaves a public page as a guest sees it`, async ({ page, fake }) => {
    await page.clock.install()
    await posting(fake)
    await page.goto('/support')
    await settled(page, fake)
    for (const address of OPEN_TO_ALL) {
      await page.evaluate(() => localStorage.clear())
      await page.goto(address)
      await page.waitForLoadState('networkidle')
      const guest = await shown(page, fake)
      await open(page, fake, 'personal', address, when)
      await expect(page.getByRole('banner').getByRole('link', { name: '로그인', exact: true }), address).toBeVisible()
      await expect.poll(() => shown(page, fake), { message: address }).toBe(guest)
      fake.restoreSignIn()
    }
  })

  for (const [persona, addresses] of SIGNED_IN) {
    test(`a sign-in of a ${persona} account that runs out ${says} leads to the sign-in and keeps the address`, async ({ page, fake }) => {
      await page.clock.install()
      await page.goto('/support')
      await settled(page, fake)
      for (const address of addresses) {
        await open(page, fake, persona, address, when)
        await expect(page, address).toHaveURL(/\/login/)
        expect(await stored(page, 'push-return-to'), address).toBe(address)
        await settled(page, fake)
        fake.restoreSignIn()
      }
    })
  }
}

test('what was typed in a posting is there again after signing in', async ({ page, fake }) => {
  await page.clock.install()
  await page.goto('/support')
  await settled(page, fake)
  await fake.signIn('employer')
  await page.evaluate((session) => localStorage.setItem('push-web-session', session), fake.sessionText('employer'))
  await page.goto('/employer/postings/new')
  const title = page.getByRole('textbox').first()
  await title.fill('남아 있어야 하는 제목')
  await page.clock.fastForward('01:00')
  fake.expire()
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
  await expect(page).toHaveURL(/\/login/)
  await page.getByRole('button', { name: '기업', exact: true }).click()
  await page.getByRole('textbox', { name: '회사 이메일' }).fill('employer@push.app')
  await page.getByRole('textbox', { name: '비밀번호' }).fill('password-123')
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page).toHaveURL(/employer\/postings\/new$/)
  await expect(title).toHaveValue('남아 있어야 하는 제목')
})
