import type { Page } from '@playwright/test'

import { expect, type FakeServer, test } from '../fake'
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

test.describe('a calendar entry of mine', () => {
  test.use(NARROW)

  const today = new Date()
  const starts = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 10, 0).toISOString()
  const ends = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 10, 30).toISOString()
  const entry = (id: string, title: string, more: object = {}) => ({ id, revision: 1, applicationId: null, type: 'CUSTOM', title, startsAt: starts, endsAt: ends, timeZone: 'Asia/Seoul', source: 'LOCAL', externalId: null, notes: '', createdAt: starts, updatedAt: starts, ...more })

  test.beforeEach(async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me?tab=activity&chip=calendar')
  })

  const add = async (page: Page, title: string) => {
    await page.getByRole('button', { name: '일정 추가' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('textbox', { name: '일정 이름' }).fill(title)
    await sheet.locator('button[type=submit]').click()
    await expect(sheet).toBeHidden()
  }
  const choose = async (page: Page, title: string, item: string) => {
    await page.getByRole('button', { name: `${title} 일정 메뉴` }).click()
    await page.getByRole('menuitem', { name: item }).click()
  }
  const sent = (fake: FakeServer, method: string) => fake.sent.filter((item) => item.method === method)

  test('is changed with its present values filled in, once, and keeps its length', async ({ page, fake }) => {
    await add(page, '검사 일정')
    await choose(page, '검사 일정', '수정하기')
    const sheet = page.getByRole('dialog', { name: '일정을 어떻게 바꿀까요?' })
    await expect(sheet.getByRole('textbox', { name: '일정 이름' })).toHaveValue('검사 일정')
    await expect(sheet.getByLabel('시간')).toHaveValue('14:00')
    await sheet.getByRole('textbox', { name: '일정 이름' }).fill('바꾼 일정')
    await sheet.getByLabel('시간').fill('16:00')
    await sheet.getByRole('button', { name: '저장하기' }).dblclick()
    await expect(sheet).toBeHidden()
    await expect(page.locator('.cal-day').getByText('바꾼 일정')).toBeVisible()
    expect(sent(fake, 'PATCH')).toHaveLength(1)
    const body = sent(fake, 'PATCH')[0]!.body as { expectedRevision: number; startsAt: string; endsAt: string }
    expect(body.expectedRevision).toBe(1)
    expect(Date.parse(body.endsAt) - Date.parse(body.startsAt)).toBe(3_600_000)
  })

  test('is deleted after the question, and a lost connection keeps the question open', async ({ page, fake }) => {
    await add(page, '검사 일정')
    await choose(page, '검사 일정', '삭제하기')
    const ask = page.getByRole('dialog', { name: '일정을 삭제할까요?' })
    expect(sent(fake, 'DELETE')).toHaveLength(0)
    const made = (await fake.read<{ id: string; title: string }[]>('/calendar/events?from=2000&to=3000')).find((event) => event.title === '검사 일정')!
    fake.fail(`DELETE /calendar/events/${made.id}`, 'offline')
    await ask.getByRole('button', { name: '삭제하기' }).click()
    await expect(ask.getByRole('alert')).toContainText('삭제하지 못했어요')
    await ask.getByRole('button', { name: '삭제하기' }).dblclick()
    await expect(ask).toBeHidden()
    await expect(page.getByText('검사 일정')).toHaveCount(0)
    expect(sent(fake, 'DELETE')).toHaveLength(2)
  })

  test('that changed or went away elsewhere says so', async ({ page, fake }) => {
    let list = [entry('gone', '사라질 일정')]
    fake.answer('GET /calendar/events', () => list)
    await page.reload()
    await choose(page, '사라질 일정', '수정하기')
    list = []
    await page.getByRole('dialog').getByRole('button', { name: '저장하기' }).click()
    await expect(page.getByText('이미 삭제된 일정이에요.')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText('사라질 일정')).toHaveCount(0)
    list = [entry('ev-1', '바뀐 일정', { revision: 7 })]
    await page.reload()
    await choose(page, '바뀐 일정', '삭제하기')
    await page.getByRole('dialog').getByRole('button', { name: '삭제하기' }).click()
    await expect(page.getByText('다른 곳에서 먼저 바뀐 일정이에요. 바뀐 내용을 확인해 주세요.')).toBeVisible()
  })

  test('is the only kind that offers either', async ({ page, fake }) => {
    fake.answer('GET /calendar/events', () => [
      entry('a', '내 일정'),
      entry('b', '구글 일정', { source: 'GOOGLE' }),
      entry('c', '지원 일정', { applicationId: 'app-fit' }),
      entry('d', '마감 일정', { source: 'POSTING' }),
    ])
    await page.reload()
    await expect(page.getByText('마감 일정')).toBeVisible()
    await expect(page.getByRole('button', { name: /일정 메뉴$/ })).toHaveCount(1)
  })
})

test.describe('my documents', () => {
  test.use(NARROW)

  test.beforeEach(async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me?tab=documents')
    await expect(page.locator('.doc-panel .doc-head')).toBeVisible()
  })

  test('an empty file is refused before it is sent', async ({ page, fake }) => {
    await page.locator('.doc-panel input[type=file]').setInputFiles({ name: '빈파일.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(0) })
    await expect(page.getByText('내용이 없는 파일이에요. 다른 파일을 골라 주세요.')).toBeVisible()
    expect(fake.sent.filter((item) => item.method === 'POST')).toHaveLength(0)
  })

  test('a deleted file stays deleted after a reload inside the undo time', async ({ page, fake }) => {
    page.on('dialog', (dialog) => void dialog.accept())
    await page.locator('.doc-panel input[type=file]').setInputFiles({ name: '검사.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') })
    await expect(page.getByText('파일을 올렸어요')).toBeVisible()
    await page.locator('.doc-panel .doc-line', { hasText: '검사' }).locator('[aria-haspopup=menu]').click()
    await page.getByRole('menuitem', { name: /삭제/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: /삭제/ }).click()
    await expect(page.getByText('서류를 삭제했어요')).toBeVisible()
    await page.reload()
    await expect.poll(() => fake.sent.filter((item) => item.method === 'DELETE').length).toBe(1)
  })
})

test('a sign-in that never reaches the server does not blame the password', async ({ page, fake }) => {
  fake.fail('POST /auth/email/login', 'offline')
  await page.goto('/login?accountType=EMPLOYER')
  await page.locator('main input[type=email]').fill('qa-check@example.invalid')
  await page.locator('main input[type=password]').fill('Check!2345678')
  await page.locator('main form button[type=submit]').click()
  await expect(page.getByText('연결이 끊겨 로그인하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')).toBeVisible()
})

test.describe('a double tap on a sheet button', () => {
  test.use(NARROW)

  test('does not reach the tab bar under the closing sheet', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me?tab=activity&chip=calendar')
    await page.getByRole('button', { name: '일정 추가' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('textbox', { name: '일정 이름' }).fill('검사 일정')
    await sheet.locator('button[type=submit]').click()
    await expect(sheet).toBeHidden()
    await page.getByRole('button', { name: '검사 일정 일정 메뉴' }).click()
    await page.getByRole('menuitem', { name: '삭제하기' }).click()
    const ask = page.getByRole('dialog', { name: '일정을 삭제할까요?' })
    const box = (await ask.getByRole('button', { name: '삭제하기' }).boundingBox())!
    const spot = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await page.mouse.click(spot.x, spot.y)
    await expect(ask).toBeHidden()
    await page.mouse.click(spot.x, spot.y)
    await page.waitForTimeout(500)
    await expect(page).toHaveURL(/chip=calendar/)
  })
})

test.describe('my profile photo', () => {
  test.use(NARROW)

  test.beforeEach(async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me?edit=1')
    await expect(page.getByRole('button', { name: '사진 바꾸기' })).toBeVisible()
  })

  const png = (size: number) => ({ name: '검사.png', mimeType: 'image/png', buffer: Buffer.alloc(size, 1) })
  const uploads = (fake: FakeServer) => fake.sent.filter((item) => item.method === 'POST')

  test('that cannot be sent says why before it is sent', async ({ page, fake }) => {
    const input = page.locator('input[type=file]')
    for (const [file, reason] of [
      [{ name: '검사.txt', mimeType: 'text/plain', buffer: Buffer.from('검사') }, 'JPG나 PNG 사진만 올릴 수 있어요.'],
      [png(0), '내용이 없는 파일이에요. 다른 파일을 골라 주세요.'],
      [png((10 << 20) + 1), '사진은 10MB까지 올릴 수 있어요.'],
    ] as const) {
      await input.setInputFiles(file)
      await expect(page.getByText(reason)).toBeVisible()
    }
    expect(uploads(fake)).toHaveLength(0)
  })

  test('that never arrives says the connection was lost', async ({ page, fake }) => {
    fake.fail('POST /uploads/images', 'offline')
    await page.locator('input[type=file]').setInputFiles(png(100))
    await expect(page.getByText('연결이 끊겨 사진을 올리지 못했어요. 다시 골라 주세요.')).toBeVisible()
  })
})

test('the bell shows the number the server counts, not the number loaded', async ({ page, fake }) => {
  fake.answer('GET /me/notifications/unread', () => ({ count: 57 }))
  await fake.signIn('personal')
  await page.goto('/')
  await expect(page.getByRole('link', { name: '알림 57개' }).or(page.getByRole('button', { name: '알림 57개' }))).toBeVisible()
})

test('a reload on the sign-up code step keeps the step and asks for no new code', async ({ page, fake }) => {
  await page.goto('/signup?accountType=EMPLOYER')
  await page.getByLabel('이름', { exact: true }).fill('검사')
  await page.locator('main input[type=email]').fill('qa-check@example-company.co.kr')
  await page.locator('main input[type=checkbox]').check({ force: true })
  await page.getByRole('button', { name: '인증 코드 받기' }).click()
  const code = page.getByRole('heading', { name: '메일로 받은 인증 코드를 입력해 주세요' })
  await expect(code).toBeVisible()
  await page.reload()
  await expect(code).toBeVisible()
  await expect(page.getByText('qa-check@example-company.co.kr')).toBeVisible()
  expect(fake.sent.filter((item) => item.path.endsWith('/auth/email/signup'))).toHaveLength(1)
  expect(await page.evaluate(() => sessionStorage.getItem('push-web-signup'))).not.toMatch(/password|code/i)
  await page.getByRole('button', { name: '이메일 바꾸기' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: '인증 코드 받기' })).toBeVisible()
})
