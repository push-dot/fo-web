import { expect, test } from '../fake'
import { NARROW } from './steps'

const LONG = 'VeryLongNameWithoutAnySpaces'.repeat(3).slice(0, 80)

const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth

test.describe('a signed-in person', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  test('a long name and a long search stay inside the screen', async ({ page, fake }) => {
    const mine = await fake.read<Record<string, unknown>>('/me/profile')
    fake.answer('GET /me/profile', () => ({ ...mine, displayName: LONG }))
    await page.goto('/me')
    await expect(page.getByText(LONG).first()).toBeVisible()
    expect(await page.evaluate(overflow)).toBe(0)
    await page.goto(`/search?q=${LONG}`)
    await expect(page.getByRole('button', { name: `${LONG} 삭제` })).toBeVisible()
    expect(await page.evaluate(overflow)).toBe(0)
  })

  test('a profile that is gone says so', async ({ page, fake }) => {
    fake.fail('GET /profiles/nobody', 404)
    fake.fail('GET /profiles/nobody', 404)
    await page.goto('/profiles/nobody')
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
  })

  test('a double press adds one schedule', async ({ page, fake }) => {
    await page.goto('/me?tab=activity&chip=calendar')
    await page.getByRole('button', { name: '일정 추가' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByLabel('날짜').fill('2026-12-28')
    await sheet.getByLabel('시간').fill('10:00')
    await sheet.getByRole('textbox', { name: '일정 이름' }).fill('검사')
    const release = fake.hold('POST /calendar/events')
    await sheet.locator('button[type=submit]').dblclick()
    await page.waitForTimeout(500)
    release()
    await expect(sheet).toBeHidden()
    expect(fake.of('POST /calendar/events')).toHaveLength(1)
  })

  test('a double press sends one offer', async ({ page, fake }) => {
    await page.goto('/profiles/u-haeun')
    await page.getByRole('button', { name: '제안하기' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('textbox', { name: '메시지' }).fill('검사')
    const release = fake.hold('POST /profiles/u-haeun/offer')
    await sheet.locator('.offer-send').dblclick()
    await page.waitForTimeout(500)
    release()
    await expect(sheet).toBeHidden()
    expect(fake.of('POST /profiles/u-haeun/offer')).toHaveLength(1)
  })

  test('an offer that is gone says so without a retry', async ({ page, fake }) => {
    fake.fail('GET /me/offers/nobody', 404)
    fake.fail('GET /me/offers/nobody', 404)
    await page.goto('/offers/nobody')
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
    await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0)
  })
})

test.describe('a company', () => {
  test.use(NARROW)

  test('an applicant that is gone says so without a retry', async ({ page, fake }) => {
    await fake.signIn('employer')
    fake.fail('GET /postings/job-1/applicants/nobody', 404)
    fake.fail('GET /postings/job-1/applicants/nobody', 404)
    await page.goto('/employer/postings/job-1/applicants/nobody')
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
    await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0)
  })
})
