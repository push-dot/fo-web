import { expect, test } from '@web/testing/e2e/fake'

const at = (baseURL: string | undefined, side: 'personal' | 'company' | '') => {
  const url = new URL(baseURL!)
  if (side) url.hostname = `${side}.${url.hostname}`
  return url.origin
}

test('the combined site keeps its own first page and its links', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('footer a', { hasText: '이용약관' })).toHaveAttribute('href', '/terms')
  await page.goto('/login')
  await expect(page.getByRole('group', { name: '계정 유형' }).getByRole('button')).toHaveCount(2)
})

test('personal starts at the job list and links the legal texts on the main site', async ({ page, baseURL }) => {
  await page.goto(`${at(baseURL, 'personal')}/`)
  await expect(page.getByRole('heading', { level: 1, name: '채용공고' })).toBeVisible()
  await expect(page.locator('footer a', { hasText: '이용약관' })).toHaveAttribute('href', `${at(baseURL, '')}/terms`)
})

test('the other account type is a link to the other host, open on its own type', async ({ page, baseURL }) => {
  await page.goto(`${at(baseURL, 'personal')}/login`)
  const types = page.getByRole('group', { name: '계정 유형' })
  await expect(types.getByRole('button', { name: '개인' })).toHaveAttribute('aria-pressed', 'true')
  await types.getByRole('link', { name: '기업' }).click()
  await expect(page).toHaveURL(`${at(baseURL, 'company')}/login?accountType=EMPLOYER`)
  await expect(types.getByRole('button', { name: '기업' })).toHaveAttribute('aria-pressed', 'true')
  await expect(types.getByRole('link', { name: '개인' })).toBeVisible()
  await types.getByRole('link', { name: '개인' }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(`${at(baseURL, 'personal')}/login?accountType=PERSONAL`)
})

test('a signed-out visit to company starts at its sign-in', async ({ page, baseURL }) => {
  await page.goto(`${at(baseURL, 'company')}/`)
  await expect(page).toHaveURL(`${at(baseURL, 'company')}/login`)
  await expect(page.getByRole('group', { name: '계정 유형' }).getByRole('button', { name: '기업' })).toHaveAttribute('aria-pressed', 'true')
})

test('a company path asked on personal ends on company', async ({ page, baseURL }) => {
  await page.goto(`${at(baseURL, 'personal')}/employer/members?x=1`)
  await expect(page).toHaveURL(new RegExp(`^${at(baseURL, 'company')}/login`))
})

for (const [side, kind, end] of [['company', 'employer', /\/employer\/(postings|verify)$/], ['company', 'personal', /company\.[^/]+\/$/], ['personal', 'employer', /personal\.[^/]+\/$/]] as const) {
  test(`a ${kind} account on ${side} stays put`, async ({ page, fake, baseURL }) => {
    await page.goto(`${at(baseURL, side)}/jobs`)
    await fake.signIn(kind)
    let loads = 0
    page.on('load', () => loads++)
    await page.goto(`${at(baseURL, side)}/`)
    await expect(page).toHaveURL(end)
    await expect(page.locator('h1').first()).toBeVisible()
    await page.waitForTimeout(1000)
    expect(loads).toBeLessThanOrEqual(1)
  })
}
