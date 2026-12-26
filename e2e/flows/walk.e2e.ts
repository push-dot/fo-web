import type { Page } from '@playwright/test'

import { expect, type FakeServer, test } from '@web/testing/e2e/fake'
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

  test('an offer that is gone says so without a retry', async ({ page, fake }) => {
    fake.fail('GET /me/offers/nobody', 404)
    fake.fail('GET /me/offers/nobody', 404)
    await page.goto('/offers/nobody')
    await expect(page.getByRole('heading', { name: '지금은 볼 수 없는 제안이에요.' })).toBeVisible()
    await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0)
  })
})

test.describe('a company', () => {
  test.use(NARROW)

  test('a double press sends one offer', async ({ page, fake }) => {
    await fake.signIn('employer')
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
    await expect(page.getByRole('button', { name: '일정 추가' })).toBeVisible()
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
    await expect(page.getByText('이미 삭제된 일정이에요.').first()).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText('사라질 일정')).toHaveCount(0)
    list = [entry('ev-1', '바뀐 일정', { revision: 7 })]
    await page.reload()
    await choose(page, '바뀐 일정', '삭제하기')
    await page.getByRole('dialog').getByRole('button', { name: '삭제하기' }).click()
    await expect(page.getByText('다른 곳에서 먼저 바뀐 일정이에요. 바뀐 내용을 확인해 주세요.').first()).toBeVisible()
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
    await expect(page.getByText('파일을 올렸어요').first()).toBeVisible()
    await page.locator('.doc-panel .doc-line', { hasText: '검사' }).locator('[aria-haspopup=menu]').click()
    await page.getByRole('menuitem', { name: /삭제/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: /삭제/ }).click()
    await expect(page.getByText('서류를 삭제했어요').first()).toBeVisible()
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
      await expect(page.getByText(reason).first()).toBeVisible()
    }
    expect(uploads(fake)).toHaveLength(0)
  })

  test('that never arrives says the connection was lost', async ({ page, fake }) => {
    fake.fail('POST /uploads/images', 'offline')
    await page.locator('input[type=file]').setInputFiles(png(100))
    await expect(page.getByText('연결이 끊겨 사진을 올리지 못했어요. 다시 골라 주세요.').first()).toBeVisible()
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

test.describe('blocking a person', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  const open = async (page: Page, fake: FakeServer) => {
    const [first] = await fake.read<{ userId: string; displayName: string }[]>('/profiles')
    await page.goto(`/profiles/${first!.userId}`)
    await page.getByRole('button', { name: '더 보기' }).click()
    await page.getByRole('menuitem', { name: '차단하기' }).click()
    return { person: first!, ask: page.getByRole('dialog', { name: `${first!.displayName}님을 차단할까요?` }) }
  }
  const sent = (fake: FakeServer) => fake.sent.filter((item) => item.method === 'POST' && item.path.endsWith('/me/blocks'))

  test('says what a block does, sends once and stays on the profile', async ({ page, fake }) => {
    const [first] = await fake.read<{ userId: string }[]>('/profiles')
    fake.answer(`GET /profiles/${first!.userId}`, () => ({ ...first, blocked: sent(fake).length > 0 }))
    const { person, ask } = await open(page, fake)
    await expect(ask).toContainText('서로의 글, 댓글, 프로필, 제안이 보이지 않고 팔로우가 끊겨요')
    await ask.getByRole('button', { name: '차단하기' }).dblclick()
    await expect(ask).toBeHidden()
    await expect(page.getByText('차단했어요').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: person.displayName })).toBeVisible()
    await expect(page.getByText('차단한 사람이에요.')).toBeVisible()
    expect(sent(fake)).toHaveLength(1)
    expect(sent(fake)[0]!.body).toEqual({ userId: person.userId })
  })

  test('keeps the question open when the connection is lost', async ({ page, fake }) => {
    fake.fail('POST /me/blocks', 'offline')
    const { ask } = await open(page, fake)
    await ask.getByRole('button', { name: '차단하기' }).click()
    await expect(ask.getByRole('alert')).toContainText('차단됐는지 확인하지 못했어요')
    await ask.getByRole('button', { name: '차단하기' }).click()
    await expect(ask).toBeHidden()
  })

  test('is offered on another person\'s post and comment, never on one\'s own', async ({ page, fake }) => {
    const me = await fake.read<{ id: string }>('/auth/me')
    const [post] = await fake.read<{ id: string; author: { id: string; employer?: boolean } }[]>('/posts')
    const author = (id: string, displayName: string) => ({ id, displayName })
    fake.answer(`GET /posts/${post!.id}`, () => ({ ...post, author: author('other-1', '김다른') }))
    fake.answer(`GET /posts/${post!.id}/comments`, () => [
      { id: 'c1', author: author('other-2', '박다른'), body: '남의 댓글', createdAt: '2026-12-01T00:00:00.000Z' },
      { id: 'c2', author: author(me.id, '나'), body: '내 댓글', createdAt: '2026-12-01T00:00:00.000Z' },
    ])
    await page.goto(`/posts/${post!.id}`)
    await expect(page.getByRole('button', { name: '남의 댓글 댓글 메뉴' })).toBeVisible()
    await page.getByRole('button', { name: '내 댓글 댓글 메뉴' }).click()
    await expect(page.getByRole('menuitem', { name: '차단하기' })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '더 보기', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: '차단하기' })).toBeVisible()
  })
})

test('a company account can reach the people it blocked', async ({ page, fake }) => {
  await fake.signIn('employer')
  await page.goto('/settings')
  await page.getByRole('link', { name: /차단한 사람/ }).click()
  await expect(page).toHaveURL(/\/settings\/blocked/)
})

test.describe('a block the server enforces', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  test('a blocked profile offers only to unblock', async ({ page, fake }) => {
    const [first] = await fake.read<{ userId: string; displayName: string }[]>('/profiles')
    let blocked = true
    fake.answer(`GET /profiles/${first!.userId}`, () => ({ ...first, blocked }))
    await page.goto(`/profiles/${first!.userId}`)
    await expect(page.getByRole('heading', { name: first!.displayName })).toBeVisible()
    await expect(page.getByRole('button', { name: '제안하기' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^팔로우/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '더 보기' })).toHaveCount(0)
    blocked = false
    await page.getByRole('button', { name: '차단 해제' }).click()
    await expect(page.getByRole('button', { name: '제안하기' })).toBeVisible()
    await expect(page.getByText('차단을 풀었어요').first()).toBeVisible()
  })

  test('blocking the author of a post that is then gone leaves the post', async ({ page, fake }) => {
    const [post] = await fake.read<{ id: string }[]>('/posts')
    fake.answer(`GET /posts/${post!.id}`, () => ({ ...post, author: { id: 'other-1', displayName: '김다른' } }))
    await page.goto(`/posts/${post!.id}`)
    await page.getByRole('button', { name: '더 보기', exact: true }).click()
    await page.getByRole('menuitem', { name: '차단하기' }).click()
    for (let request = 0; request < 3; request += 1) fake.fail(`GET /posts/${post!.id}`, 404)
    await page.getByRole('dialog').getByRole('button', { name: '차단하기' }).click()
    await expect(page).toHaveURL(/\/social$/)
  })

  test('a refused follow and comment read as unavailable, not as a block', async ({ page, fake }) => {
    const [first] = await fake.read<{ userId: string }[]>('/profiles')
    fake.fail(`POST /users/${first!.userId}/follow`, 403)
    fake.answer(`GET /profiles/${first!.userId}`, () => ({ ...first, following: false }))
    await page.goto(`/profiles/${first!.userId}`)
    await page.getByRole('button', { name: '팔로우', exact: true }).click()
    await expect(page.getByText('지금은 팔로우할 수 없는 사람이에요.').first()).toBeVisible()
    const [post] = await fake.read<{ id: string }[]>('/posts')
    fake.fail(`POST /posts/${post!.id}/comments`, 404)
    await page.goto(`/posts/${post!.id}`)
    await page.getByRole('textbox', { name: '댓글', exact: true }).fill('검사')
    await page.getByRole('button', { name: '보내기' }).click()
    await expect(page.getByText('지금은 댓글을 남길 수 없는 글이에요.')).toBeVisible()
  })
})

test.describe('pictures of a post', () => {
  test.use(NARROW)

  const compose = async (page: Page, fake: FakeServer) => {
    await fake.signIn('personal')
    await page.goto('/social')
    await page.getByRole('button', { name: '글쓰기' }).first().click()
    return page.getByRole('dialog')
  }
  const png = (name: string) => ({ name, mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a', 'hex') })

  test('a wrong file is refused with the reason and nothing is sent', async ({ page, fake }) => {
    const sheet = await compose(page, fake)
    await sheet.locator('input[type=file]').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') })
    await expect(sheet.getByText('JPG, PNG, WebP 사진만 올릴 수 있어요.')).toBeVisible()
    await expect(sheet.locator('.cmp-files li')).toHaveCount(0)
  })

  test('a picked picture can be taken out again', async ({ page, fake }) => {
    const sheet = await compose(page, fake)
    await sheet.locator('input[type=file]').setInputFiles([png('a.png'), png('b.png')])
    await sheet.getByRole('button', { name: 'a 빼기' }).click()
    await expect(sheet.locator('.cmp-files li')).toHaveText(['b'])
  })
})

test.describe('writing on the community', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  const compose = async (page: Page) => {
    await page.goto('/social')
    await page.getByRole('button', { name: '글쓰기' }).first().click()
    const sheet = page.getByRole('dialog', { name: '글쓰기' })
    await sheet.locator('select').selectOption('daily')
    await sheet.getByLabel('제목').fill('검사 제목')
    await sheet.getByLabel('내용').fill('검사 내용')
    return sheet
  }

  test('a post sent again after a lost connection carries the same key', async ({ page, fake }) => {
    const sheet = await compose(page)
    fake.fail('POST /posts', 'offline')
    await sheet.getByRole('button', { name: '올리기' }).click()
    await expect(sheet.getByText('인터넷 연결을 확인하고')).toBeVisible()
    await sheet.getByRole('button', { name: '올리기' }).click()
    await expect(sheet).toBeHidden()
    const keys = fake.sent.filter((item) => item.method === 'POST' && item.path.endsWith('/posts')).map((item) => item.key)
    expect(keys).toHaveLength(2)
    expect(keys[1]).toBe(keys[0])
  })

  test('closing a written post asks first', async ({ page }) => {
    const sheet = await compose(page)
    await page.keyboard.press('Escape')
    const ask = page.getByRole('dialog', { name: '쓰던 글을 버릴까요?' })
    await ask.getByRole('button', { name: '계속 쓰기' }).click()
    await expect(sheet.getByLabel('내용')).toHaveValue('검사 내용')
    await sheet.getByRole('button', { name: '닫기' }).click()
    await ask.getByRole('button', { name: '버리기' }).click()
    await expect(sheet).toBeHidden()
  })

  test('copying a link says so when the browser refuses', async ({ page, fake }) => {
    const [post] = await fake.read<{ id: string }[]>('/posts')
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } })
      document.execCommand = () => false
    })
    await page.goto(`/posts/${post!.id}`)
    await page.getByRole('button', { name: '더 보기', exact: true }).click()
    await page.getByRole('menuitem', { name: '링크 복사' }).click()
    await expect(page.getByText('링크를 복사하지 못했어요').first()).toBeVisible()
  })
})

test('a reply to a comment that is gone says so and reads the comments again', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [post] = await fake.read<{ id: string }[]>('/posts')
  const comment = { id: 'c1', author: { id: 'other-2', displayName: '박다른' }, body: '지워질 댓글', createdAt: '2026-12-01T00:00:00.000Z' }
  let deleted = false
  fake.answer(`GET /posts/${post!.id}/comments`, () => [deleted ? { ...comment, body: '삭제된 댓글이에요', deleted: true } : comment])
  await page.goto(`/posts/${post!.id}`)
  await page.getByRole('button', { name: '답글 달기' }).click()
  await page.getByRole('textbox', { name: '답글' }).fill('검사 답글')
  deleted = true
  fake.fail(`POST /posts/${post!.id}/comments`, 404)
  await page.locator('.reply-actions .pri').click()
  await expect(page.getByText('지금은 이 댓글에 답글을 남길 수 없어요.')).toBeVisible()
  await expect(page.getByText('삭제된 댓글이에요')).toBeVisible()
})

test.describe('something that is gone while it is open', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  const back = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
  const lost = (page: Page) => page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })
  const gone = (fake: FakeServer, key: string) => fake.fail(key, 404)

  test('a post found gone on return keeps the unsent comment', async ({ page, fake }) => {
    const [post] = await fake.read<{ id: string }[]>('/posts')
    await page.goto(`/posts/${post!.id}`)
    await page.getByRole('textbox', { name: '댓글', exact: true }).fill('검사 쓰던 댓글')
    gone(fake, `GET /posts/${post!.id}`)
    await back(page)
    await expect(lost(page)).toBeVisible()
    await expect(page.getByRole('textbox', { name: '쓰던 글' })).toHaveValue('검사 쓰던 댓글')
  })

  test('a refused comment on a gone post shows the not-found page', async ({ page, fake }) => {
    const [post] = await fake.read<{ id: string }[]>('/posts')
    await page.goto(`/posts/${post!.id}`)
    await page.getByRole('textbox', { name: '댓글', exact: true }).fill('검사 댓글')
    gone(fake, `POST /posts/${post!.id}/comments`)
    gone(fake, `GET /posts/${post!.id}`)
    await page.getByRole('button', { name: '보내기' }).click()
    await expect(lost(page)).toBeVisible()
    await expect(page.getByRole('textbox', { name: '쓰던 글' })).toHaveValue('검사 댓글')
  })

  test('an offer to a gone profile keeps the message', async ({ page, fake }) => {
    const [first] = await fake.read<{ userId: string }[]>('/profiles')
    fake.answer(`GET /profiles/${first!.userId}`, () => ({ ...first, offered: false }))
    await page.goto(`/profiles/${first!.userId}`)
    await page.getByRole('button', { name: '제안하기' }).click()
    await page.getByRole('textbox', { name: '메시지' }).fill('검사 제안 글')
    gone(fake, `POST /profiles/${first!.userId}/offer`)
    gone(fake, `GET /profiles/${first!.userId}`)
    await page.getByRole('button', { name: '제안 보내기' }).click()
    await expect(lost(page)).toBeVisible()
    await expect(page.getByRole('textbox', { name: '쓰던 글' })).toHaveValue('검사 제안 글')
  })
})

test.describe('reporting', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  const open = async (page: Page, fake: FakeServer) => {
    const [sample] = await fake.read<{ id: string }[]>('/posts')
    const comments = await fake.read(`/posts/${sample!.id}/comments`)
    // The server takes a report only for a UUID.
    const post = { ...sample!, id: '0f8b6c1e-6a3d-4c52-9d0e-2b7a5e1f4a90', author: { id: 'other-1', displayName: '김다른' } }
    fake.answer(`GET /posts/${post.id}`, () => post)
    fake.answer(`GET /posts/${post.id}/comments`, () => comments)
    await page.goto(`/posts/${post.id}`)
    await page.getByRole('button', { name: '더 보기', exact: true }).click()
    await page.getByRole('menuitem', { name: '신고하기' }).click()
    const ask = page.getByRole('dialog', { name: '글 신고하기' })
    await ask.getByRole('radio', { name: '광고·도배' }).check()
    return { post, ask }
  }
  const sent = (fake: FakeServer) => fake.sent.filter((item) => item.path.endsWith('/me/content-reports'))

  test('sends once, thanks and offers to block', async ({ page, fake }) => {
    const { post, ask } = await open(page, fake)
    await expect(ask).toContainText('최대 3년 동안 보관하고')
    await ask.getByRole('button', { name: '신고 보내기' }).dblclick()
    await expect(page.getByText('신고했어요. 알려 주셔서 고마워요.')).toBeVisible()
    expect(sent(fake).map((item) => item.body)).toEqual([{ targetType: 'post', targetId: post.id, reason: 'spam' }])
    await page.getByRole('button', { name: '차단하기' }).click()
    await expect(page.getByRole('dialog', { name: '김다른님을 차단할까요?' })).toBeVisible()
  })

  test('keeps what was written and the same key when the connection is lost', async ({ page, fake }) => {
    const { ask } = await open(page, fake)
    await ask.getByRole('textbox').fill('검사 메모')
    fake.fail('POST /me/content-reports', 'offline')
    await ask.getByRole('button', { name: '신고 보내기' }).click()
    await expect(ask.getByRole('alert')).toContainText('인터넷 연결')
    await expect(ask.getByRole('textbox')).toHaveValue('검사 메모')
    await ask.getByRole('button', { name: '신고 보내기' }).click()
    await expect(page.getByText('신고했어요.')).toBeVisible()
    expect(sent(fake)[1]!.key).toBe(sent(fake)[0]!.key)
  })
})

test.describe('editing what one wrote', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  const mine = async (fake: FakeServer) => {
    const me = await fake.read<{ id: string }>('/auth/me')
    const [post] = await fake.read<{ id: string; title: string }[]>('/posts')
    const owned = { ...post!, author: { id: me.id, displayName: '나' }, imageUrls: ['/api/v1/uploads/images/one', '/api/v1/uploads/images/two'] }
    fake.answer(`GET /posts/${owned.id}`, () => owned)
    return owned
  }
  const patches = (fake: FakeServer) => fake.sent.filter((item) => item.method === 'PATCH')
  const edit = async (page: Page) => {
    await page.getByRole('button', { name: '더 보기', exact: true }).click()
    await page.getByRole('menuitem', { name: '수정하기' }).click()
    return page.getByRole('dialog', { name: '글 수정하기' })
  }

  test('a post sends only what changed, once', async ({ page, fake }) => {
    const post = await mine(fake)
    await page.goto(`/posts/${post.id}`)
    const sheet = await edit(page)
    await expect(sheet.getByLabel('제목')).toHaveValue(post.title)
    await sheet.getByLabel('제목').fill('검사 새 제목')
    await sheet.getByRole('button', { name: '사진 1 빼기' }).click()
    await sheet.getByRole('button', { name: '저장하기' }).dblclick()
    await expect(sheet).toBeHidden()
    expect(patches(fake).map((item) => item.body)).toEqual([{ title: '검사 새 제목', imageKeys: ['two'] }])
  })

  test('nothing changed closes without a call, a change asks before it is lost', async ({ page, fake }) => {
    const post = await mine(fake)
    await page.goto(`/posts/${post.id}`)
    let sheet = await edit(page)
    await sheet.getByRole('button', { name: '저장하기' }).click()
    await expect(sheet).toBeHidden()
    sheet = await edit(page)
    await sheet.getByLabel('내용').fill('검사 바꾼 내용')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: '쓰던 글을 버릴까요?' })).toBeVisible()
    expect(patches(fake)).toHaveLength(0)
  })

  test('a comment is changed in place and keeps the text when refused', async ({ page, fake }) => {
    const post = await mine(fake)
    const me = await fake.read<{ id: string }>('/auth/me')
    fake.answer(`GET /posts/${post.id}/comments`, () => [{ id: 'c1', author: { id: me.id, displayName: '나' }, body: '검사 옛 댓글', createdAt: '2026-12-01T00:00:00.000Z', editedAt: '2026-12-02T00:00:00.000Z' }])
    await page.goto(`/posts/${post.id}`)
    await expect(page.getByText('수정됨')).toBeVisible()
    await page.getByRole('button', { name: '검사 옛 댓글 댓글 메뉴' }).click()
    await page.getByRole('menuitem', { name: '수정하기' }).click()
    await page.getByRole('textbox', { name: '댓글 수정' }).fill('검사 새 댓글')
    fake.fail(`PATCH /posts/${post.id}/comments/c1`, 403)
    await page.getByRole('button', { name: '저장하기' }).click()
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('이 댓글은 수정할 수 없어요.')
    await expect(page.getByRole('textbox', { name: '댓글 수정' })).toHaveValue('검사 새 댓글')
  })
})

test.describe('something the operator hid', () => {
  test.use(NARROW)

  test('only its author reads the mark', async ({ page, fake }) => {
    await fake.signIn('personal')
    const me = await fake.read<{ id: string }>('/auth/me')
    const [post] = await fake.read<{ id: string }[]>('/posts')
    const author = { id: me.id, displayName: '나' }
    fake.answer(`GET /posts/${post!.id}`, () => ({ ...post, author, hidden: true }))
    fake.answer(`GET /posts/${post!.id}/comments`, () => [{ id: 'c1', author, body: '검사 가려진 댓글', hidden: true, createdAt: '2026-12-01T00:00:00.000Z' }])
    await page.goto(`/posts/${post!.id}#comment-c1`)
    await expect(page.getByText('가려진 글이에요. 나에게만 보여요.')).toBeVisible()
    await expect(page.getByText('가려진 댓글이에요. 나에게만 보여요.')).toBeInViewport()
  })
})

test('a reason is chosen with a button of ordinary size', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [post] = await fake.read<{ id: string }[]>('/posts')
  fake.answer(`GET /posts/${post!.id}`, () => ({ ...post, author: { id: 'other-1', displayName: '김다른' } }))
  await page.goto(`/posts/${post!.id}`)
  await page.getByRole('button', { name: '더 보기', exact: true }).click()
  await page.getByRole('menuitem', { name: '신고하기' }).click()
  const box = await page.getByRole('radio', { name: '광고·도배' }).boundingBox()
  expect(box!.width).toBeLessThanOrEqual(24)
  expect(box!.height).toBeLessThanOrEqual(24)
  const chosen = page.getByRole('dialog').locator('label', { hasText: '광고·도배' })
  await page.getByRole('radio', { name: '광고·도배' }).check()
  await expect(chosen).toHaveCSS('border-top-left-radius', '12px')
  const frame = await chosen.boundingBox()
  const button = await page.getByRole('radio', { name: '광고·도배' }).boundingBox()
  expect(button!.x - frame!.x).toBeGreaterThanOrEqual(12)
})

test('a link typed without https is added', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?tab=links')
  await page.getByRole('button', { name: '링크 추가' }).first().click()
  const sheet = page.getByRole('dialog', { name: '링크 추가' })
  await sheet.getByRole('textbox').fill('github.com/geomsa')
  await sheet.getByRole('button', { name: '추가', exact: true }).click()
  await expect(sheet).toBeHidden()
  expect(fake.sent.find((item) => item.method === 'POST' && item.path.endsWith('/me/links'))?.body).toMatchObject({ url: 'https://github.com/geomsa' })
})

test('a pasted address in the profile does not widen the page', async ({ page, fake }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await fake.signIn('personal')
  const profile = await fake.read<Record<string, unknown>>('/me/profile')
  const run = 'a'.repeat(120)
  fake.answer('GET /me/profile', () => ({ ...profile, headline: run, intro: run.repeat(3), careers: [{ company: run, role: run, startedOn: '2020-01-01', endedOn: null, description: run }] }))
  await page.goto('/me')
  await expect(page.getByText(run).first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test.describe('a posting past its deadline', () => {
  const id = '22222222-2222-4333-8444-555555555555'
  const postingDue = async (fake: FakeServer, deadline: string | null) => {
    const list = await fake.read<Record<string, unknown>[]>('/postings')
    const posting = { ...list[0]!, id, deadline, description: '검사', requirements: [], preferred: [], applyMethod: 'PUSH', applied: false, applicationWithdrawn: false, bookmarked: false, isSample: false }
    fake.answer(`GET /postings/${id}`, () => posting)
    fake.answer('GET /me/contact', () => ({ phone: '+821000000000', phoneVerified: true, email: 'geomsa@example.com', emailVerified: true }))
  }

  for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati']) {
    test.describe(zone, () => {
      test.use({ timezoneId: zone })
      for (const [moment, open] of [['2026-12-25T23:59:00+09:00', true], ['2026-12-26T00:01:00+09:00', false]] as const) {
        test(`closes at Korean midnight, ${moment}`, async ({ page, fake }) => {
          await page.clock.setFixedTime(new Date(moment))
          await fake.signIn('personal')
          await postingDue(fake, '2026-12-25')
          await page.goto(`/postings/${id}`)
          const apply = page.locator('main').getByRole('button', { name: '지원하기' }).filter({ visible: true }).first()
          await expect(apply).toBeEnabled({ enabled: open })
          await expect(page.getByText('지원 기간이 끝났어요.').filter({ visible: true })).toHaveCount(open ? 0 : 1)
          if (!open) await expect(apply).toHaveAccessibleDescription('지원 기간이 끝났어요.')
          await expect(page.getByText('12월 25일 마감').first()).toBeVisible()
          await expect(page.getByRole('button', { name: '북마크' }).filter({ visible: true }).first()).toBeEnabled()
        })
      }
    })
  }

  test('keeps apply on for the person who accepted an offer for it', async ({ page, fake }) => {
    await fake.signIn('personal')
    await postingDue(fake, '2020-01-01')
    fake.paged('GET /me/offers', [[{ id: 'o1', status: 'ACCEPTED', posting: { id, company: '검사', title: '검사', imageUrl: null }, message: '', createdAt: '2019-12-01T00:00:00Z', readAt: null, sender: { id: 's', displayName: '검사' }, recipient: { id: 'r', displayName: '검사' } }]])
    await page.goto(`/postings/${id}`)
    await expect(page.locator('main').getByRole('button', { name: '지원하기' }).filter({ visible: true }).first()).toBeEnabled()
    await expect(page.getByText('지원 기간이 끝났어요.')).toHaveCount(0)
  })

  test('keeps a posting without a deadline open', async ({ page, fake }) => {
    await fake.signIn('personal')
    await postingDue(fake, null)
    await page.goto(`/postings/${id}`)
    await expect(page.locator('main').getByRole('button', { name: '지원하기' }).filter({ visible: true }).first()).toBeEnabled()
  })

  test('says so in a form sent after the deadline and keeps what was chosen', async ({ page, fake }) => {
    await fake.signIn('personal')
    await postingDue(fake, new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10))
    fake.answer(`POST /postings/${id}/apply`, () => null)
    const caught: string[] = []
    await page.route(`**/postings/${id}/apply`, (route) => {
      caught.push(`${route.request().method()} ${route.request().url()}`)
      return route.fulfill({ status: 409, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { code: 'POSTING_DEADLINE_PASSED', message: 'passed', userMessage: '지원 기간이 끝났어요.' } }) })
    })
    await page.goto(`/postings/${id}`)
    await page.locator('main').getByRole('button', { name: '지원하기' }).filter({ visible: true }).first().click()
    const sheet = page.getByRole('dialog')
    const consent = sheet.getByRole('checkbox', { name: /필수/ })
    await sheet.getByText('지원 정보를 기업에 제공하는 데 동의해요').click()
    const chosen = () => sheet.getByRole('checkbox').evaluateAll((boxes) => boxes.map((box) => (box as HTMLInputElement).checked))
    for (const box of await sheet.getByRole('checkbox').all()) await box.check({ force: true })
    const before = await chosen()
    await sheet.getByRole('button', { name: /지원하기$/ }).click()
    await expect(sheet.getByRole('alert')).toContainText('지원 기간이 끝났어요.')
    await expect(consent).toBeChecked()
    expect(await chosen()).toEqual(before)
    const asked = process.env.VITE_OWN_API === '1' ? new URL(page.url()).origin : 'https://push-be.youngjoon568.workers.dev'
    expect(caught).toEqual([`POST ${asked}/api/v1/postings/${id}/apply`])
    await expect(sheet.getByRole('button', { name: /지원하기$/ })).toBeDisabled()
    await expect(sheet.getByRole('button', { name: /다시/ })).toHaveCount(0)
  })
})

test('the number cannot change while its code is being sent', async ({ page, fake }) => {
  await page.goto('/signup')
  await page.getByRole('button', { name: '휴대폰 번호로 시작하기' }).click()
  const number = page.getByRole('textbox', { name: '휴대폰 번호' })
  await number.fill('01000000000')
  const release = fake.hold('POST /auth/phone/send')
  await page.getByRole('button', { name: '인증번호 받기' }).click()
  await expect(number).not.toBeEditable()
  release()
  await expect(page.getByText('010-0000-0000')).toBeVisible()
})

test('a lost connection at the code step is called a lost connection', async ({ page, fake }) => {
  await page.goto('/signup')
  await page.getByRole('button', { name: '휴대폰 번호로 시작하기' }).click()
  await page.getByRole('textbox', { name: '휴대폰 번호' }).fill('01000000000')
  await page.getByRole('button', { name: '인증번호 받기' }).click()
  await expect(page.getByText('6자리 번호를 보냈어요')).toBeVisible()
  fake.fail('POST /auth/phone/verify', 'offline')
  await page.getByRole('textbox').fill('111111')
  await page.getByRole('button', { name: '확인' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('연결이 끊겨')
})

test('the company email cannot change while its code is being sent', async ({ page, fake }) => {
  await page.goto('/signup?accountType=EMPLOYER')
  await page.getByRole('textbox', { name: '이름' }).fill('검사')
  const email = page.locator('main form input[type=email]')
  await email.fill('geomsa@example.com')
  await page.locator('main form input[type=checkbox]').check({ force: true })
  const release = fake.hold('POST /auth/email/signup')
  await page.locator('main form button[type=submit]').click()
  await expect(email).not.toBeEditable()
  release()
})

test('a refused file is said where the person can see it', async ({ page, fake }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await fake.signIn('personal')
  await page.goto('/me?tab=documents')
  await expect(page.getByRole('button', { name: '파일 올리기' })).toBeVisible()
  await page.locator('input[type=file]').first().setInputFiles({ name: '검사.hwp', mimeType: 'application/x-hwp', buffer: Buffer.from('x') })
  await expect(page.getByRole('alert').filter({ hasText: '검사' })).toBeInViewport()
})

for (const width of [390, 1280]) {
  test(`a blocked profile shows the name, the picture and the way back, ${width}`, async ({ page, fake }) => {
    await page.setViewportSize({ width, height: 844 })
    await fake.signIn('personal')
    const profile = await fake.read<Record<string, unknown>>('/me/profile')
    let blocked = true
    fake.answer('GET /profiles/other-1', () => ({ ...profile, userId: 'other-1', displayName: '김다른', headline: '검사 한 줄', intro: '검사 소개', skills: ['검사기술'], blocked, following: false }))
    fake.answer('DELETE /me/blocks/other-1', () => {
      blocked = false
      return null
    })
    await page.addInitScript((copy) => localStorage.setItem('push:detail:["profile","other-1"]', copy), JSON.stringify({ ...profile, userId: 'other-1', displayName: '김다른', intro: '검사 소개' }))
    const release = fake.hold('GET /profiles/other-1')
    await page.goto('/profiles/other-1')
    await expect.poll(() => fake.of('GET /profiles/other-1').length).toBeGreaterThan(0)
    await expect(page.getByText('검사 소개')).toHaveCount(0)
    release()
    await expect(page.getByRole('heading', { name: '김다른' })).toBeVisible()
    await expect(page.getByText('차단한 사람이에요.')).toBeVisible()
    for (const hidden of ['검사 한 줄', '검사 소개', '검사기술', '팔로워', '게시글 ']) await expect(page.locator('main').getByText(hidden)).toHaveCount(0)
    for (const name of ['제안하기', '팔로우', '공유', '더 보기']) await expect(page.locator('main').getByRole('button', { name, exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: '차단 해제' }).click()
    await expect(page.getByText('검사 소개')).toBeVisible()
    await expect(page.getByText('차단한 사람이에요.')).toHaveCount(0)
  })
}

test('a failed read-all says so and stays off when nothing is unread', async ({ page, fake }) => {
  await fake.signIn('personal')
  const item = { id: 'n1', type: 'NOTICE', title: '검사 알림', body: '내용', createdAt: '2026-12-01T00:00:00.000Z', readAt: null as string | null }
  fake.answer('GET /me/notifications/unread', () => ({ count: item.readAt ? 0 : 1 }))
  fake.paged('GET /me/notifications', [[item]])
  fake.fail('POST /me/notifications/read', 'offline')
  await page.goto('/notifications')
  const all = page.getByRole('button', { name: '모두 읽음' })
  await all.click()
  await expect(page.getByText('읽음으로 바뀌었는지 확인하지 못했어요.').first()).toBeVisible()
  item.readAt = '2026-12-02T00:00:00.000Z'
  await page.reload()
  await expect(page.getByText('검사 알림')).toBeVisible()
  await expect(all).toBeDisabled()
})

test('account deletion cannot be left or sent twice while it runs', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/settings')
  await page.getByRole('button', { name: /탈퇴/ }).click()
  const release = fake.hold('DELETE /me')
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: '탈퇴', exact: true }).dblclick()
  const cancel = dialog.getByRole('button', { name: '취소' })
  await expect(cancel).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(cancel).toBeDisabled()
  expect(fake.of('DELETE /me')).toHaveLength(1)
  release()
  await expect(page).not.toHaveURL(/\/settings/)
})

test.describe('unblocking a profile the server had emptied', () => {
  const emptied = { userId: 'other-1', displayName: '김다른', avatarUrl: null, headline: '', jobCategory: null, tenureYears: null, careerStatus: null, openToOffers: false, intro: '', careers: [], skills: [], followerCount: 0, followingCount: 0, postCount: 0, resumeSourceId: null, contact: '', verifiedCompany: null, updatedAt: '1970-01-01T00:00:00Z', following: false, offered: false, blocked: true }
  const full = { ...emptied, headline: '검사 한 줄', intro: '검사 소개', followerCount: 3, updatedAt: '2026-12-01T00:00:00Z', blocked: false }

  const open = async (page: Page, fake: FakeServer) => {
    await fake.signIn('personal')
    let blocked = true
    fake.answer('GET /profiles/other-1', () => (blocked ? emptied : full))
    fake.answer('DELETE /me/blocks/other-1', () => {
      blocked = false
      return null
    })
    await page.goto('/profiles/other-1')
    await expect(page.getByText('차단한 사람이에요.')).toBeVisible()
  }
  const hasNoEmptyProfile = async (page: Page) => {
    for (const text of ['팔로워', '제안하기', '1970']) await expect(page.locator('main').getByText(text)).toHaveCount(0)
  }

  test('waits for the full profile on a slow line', async ({ page, fake }) => {
    await open(page, fake)
    const release = fake.hold('GET /profiles/other-1')
    await page.getByRole('button', { name: '차단 해제' }).click()
    await expect(page.locator('main[aria-busy="true"]')).toBeVisible()
    await hasNoEmptyProfile(page)
    release()
    await expect(page.getByText('검사 소개')).toBeVisible()
    await expect(page.getByText('차단을 풀었어요').first()).toBeVisible()
  })

  test('says it could not load on a lost connection, also on the next visit', async ({ page, fake }) => {
    await open(page, fake)
    for (let request = 0; request < 6; request += 1) fake.fail('GET /profiles/other-1', 'offline')
    await page.getByRole('button', { name: '차단 해제' }).click()
    const again = page.getByRole('button', { name: '다시 시도' })
    await expect(again).toBeVisible()
    await hasNoEmptyProfile(page)
    await page.reload()
    await expect(again).toBeVisible()
    await hasNoEmptyProfile(page)
    await expect(page.getByText('차단한 사람이에요.')).toHaveCount(0)
  })
})

test('a company address that the server would refuse is named at the field', async ({ page, fake }) => {
  await page.goto('/signup?accountType=EMPLOYER')
  await page.locator('main form input[autocomplete=name]').fill('검사')
  await page.getByText('만 14세', { exact: false }).first().click()
  const email = page.getByRole('textbox', { name: '이메일' })
  const send = page.locator('main form button[type=submit]')
  await email.fill('geomsa@company')
  await send.click()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('이메일 주소를 끝까지 확인해 주세요.')
  expect(fake.of('POST /auth/email/signup')).toHaveLength(0)
  await page.route('**/auth/email/signup', (route) => route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { code: 'VALIDATION_ERROR', message: 'must be an email', details: { field: 'email' } } }) }))
  await email.fill('geomsa@company.invalid')
  await send.click()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('이메일 주소를 끝까지 확인해 주세요.')
})

test('a late posting says when the offers cannot be read and opens applying after a retry', async ({ page, fake }) => {
  await fake.signIn('personal')
  const id = '33333333-2222-4333-8444-555555555555'
  const listed = await fake.read<Record<string, unknown>>('/postings/p2')
  fake.answer(`GET /postings/${id}`, () => ({ ...listed, id, applied: false, deadline: '2026-01-01' }))
  fake.paged('GET /me/offers', [[{ id: 'o1', status: 'ACCEPTED', posting: { id }, createdAt: '2026-01-01T00:00:00.000Z' }]])
  for (let request = 0; request < 8; request += 1) fake.fail('GET /me/offers', 500)
  await page.goto(`/postings/${id}`)
  const again = page.getByRole('button', { name: '다시 시도' }).filter({ visible: true })
  const apply = page.locator('main').getByRole('button', { name: '지원하기' }).filter({ visible: true }).first()
  await expect(page.getByText('받은 제안을 불러오지 못했어요.').filter({ visible: true })).toBeVisible()
  await expect(apply).toBeDisabled()
  await expect.poll(async () => {
    await again.click({ timeout: 500 }).catch(() => undefined)
    return apply.isEnabled()
  }).toBe(true)
  await expect(again).toHaveCount(0)
})

test('an offer is answered once, and one that disappears keeps the typed reply', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [first] = await fake.read<Record<string, unknown>[]>('/me/offers')
  const id = String(first!.id)
  const offer = { ...first, status: 'PENDING', canMessage: false }
  fake.answer(`GET /me/offers/${id}`, () => offer)
  fake.answer(`POST /me/offers/${id}/accept`, () => offer)
  const release = fake.hold(`POST /me/offers/${id}/accept`)
  await page.goto(`/offers/${id}`)
  await page.getByRole('button', { name: /수락/ }).dblclick()
  offer.status = 'ACCEPTED'
  offer.canMessage = true
  release()
  const reply = page.getByRole('textbox', { name: /메시지/ })
  await reply.fill('검사 쓰던 답장')
  expect(fake.of(`POST /me/offers/${id}/accept`)).toHaveLength(1)
  for (let request = 0; request < 4; request += 1) fake.fail(`GET /me/offers/${id}`, 404)
  fake.fail(`POST /me/offers/${id}/messages`, 404)
  await reply.press('Enter')
  await expect(page.getByRole('heading', { name: '지금은 볼 수 없는 제안이에요.' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: '쓰던 글' })).toHaveValue('검사 쓰던 답장')
})
