import type { Page } from '@playwright/test'
import type { Contact, PostingDetail } from '@web/testing/e2e/api'
import { expect, test, type FakeServer } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

test.use(NARROW)

const ID = '7b1c0e4a-5d2f-4a8b-9c3e-1f2a3b4c5d6e'

const openPosting = async (page: Page, fake: FakeServer, server: { applied: boolean; bookmarked: boolean }) => {
  await fake.signIn('personal')
  const listed = await fake.read<PostingDetail>('/postings/p2')
  fake.answer<PostingDetail>(`GET /postings/${ID}`, () => ({ ...listed, id: ID, ...server }))
  fake.answer<Contact>('GET /me/contact', () => ({ phone: '010-0000-0000', email: 'me@push.app', loginEmail: 'me@push.app' }))
  await page.goto(`/postings/${ID}`)
}

const pressApply = async (page: Page) => {
  await page.getByRole('button', { name: '지원하기' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('checkbox', { name: /서버 개발자 이력서/ }).check()
  await sheet.getByText('[필수] 지원 정보를 기업에 제공하는 데 동의해요').click()
  await sheet.getByRole('button', { name: /지원하기$/ }).click()
  return sheet
}

test('an application whose answer was lost is read and said as sent', async ({ page, fake }) => {
  const server = { applied: false, bookmarked: false }
  await openPosting(page, fake, server)
  const key = `POST /postings/${ID}/apply`
  fake.fail(key, 'offline')
  const release = fake.hold(key)
  const sheet = await pressApply(page)
  server.applied = true
  release()
  await expect(page.getByText(/^지원했어요/).first()).toBeVisible()
  await expect(sheet).toHaveCount(0)
})

test('an application with no answer and no reading says it is not known', async ({ page, fake }) => {
  await openPosting(page, fake, { applied: false, bookmarked: false })
  const key = `POST /postings/${ID}/apply`
  fake.fail(key, 'offline')
  const release = fake.hold(key)
  const sheet = await pressApply(page)
  for (let i = 0; i < 2; i++) fake.fail(`GET /postings/${ID}`, 'offline')
  release()
  await expect(sheet.getByText('지원됐는지 확인하지 못했어요')).toBeVisible()
  await expect(sheet.getByText('지원을 보내지 못했어요')).toHaveCount(0)
})

test('a bookmark whose answer was lost is not called a failure', async ({ page, fake }) => {
  const server = { applied: false, bookmarked: false }
  await openPosting(page, fake, server)
  const key = `POST /postings/${ID}/bookmark`
  fake.fail(key, 'offline')
  const release = fake.hold(key)
  const button = page.getByRole('button', { name: '북마크' }).filter({ visible: true })
  await button.click()
  server.bookmarked = true
  release()
  await expect(page.getByText('공고를 북마크했어요').first()).toBeVisible()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
})

test('an offer answer with no reply and no reading says it is not known', async ({ page, fake }) => {
  await fake.signIn('personal')
  const offer = await fake.read<Record<string, unknown>>('/me/offers/offer-1')
  fake.answer('GET /me/offers/offer-1', () => ({ ...offer, status: 'SENT' }))
  await page.goto('/offers/offer-1')
  const decline = page.getByRole('button', { name: '거절' })
  await expect(decline).toBeVisible()
  const key = 'POST /me/offers/offer-1/decline'
  fake.fail(key, 'offline')
  const release = fake.hold(key)
  await decline.click()
  for (let i = 0; i < 6; i++) fake.fail('GET /me/offers/offer-1', 'offline')
  release()
  await expect(page.getByText('연결이 끊겨서 답이 갔는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
})

test('a file whose upload answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?tab=documents')
  await expect(page.locator('.doc-head')).toBeVisible()
  fake.fail('POST /sources', 'offline')
  await page.locator('input[type=file]').setInputFiles({ name: '도착.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') })
  await expect(page.getByText('연결이 끊겨서 파일이 올라갔는지 확인하지 못했어요. 목록을 확인하고 다시 올려 주세요.').first()).toBeVisible()
})

test('a new file name whose answer was lost says it is not known and reads the list again', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [first] = await fake.read<Record<string, unknown>[]>('/sources')
  let files = [{ ...first, id: 'old', fileName: '처음.pdf', origin: 'AI' }]
  fake.answer('GET /sources', () => files)
  fake.answer('GET /documents/old', () => ({ id: 'old', revision: 1 }))
  await page.goto('/me?tab=documents')
  await page.getByRole('button', { name: /처음.*더 보기/ }).click()
  await page.getByRole('menuitem', { name: /이름/ }).click()
  await page.getByRole('dialog').getByRole('textbox').fill('나중')
  const sent = () => fake.sent.filter((item) => item.method === 'PATCH')
  const before = sent().length
  await page.route('**/*', (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback()
    files = [{ ...files[0]!, fileName: '나중.pdf' }]
    return route.abort('internetdisconnected')
  })
  await page.getByRole('dialog').getByRole('button', { name: '저장' }).click()
  await expect(page.getByText('연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
  await expect(page.getByRole('button', { name: /나중.*더 보기/ })).toBeVisible()
  expect(sent().length).toBe(before)
})

test('a removed link whose answer was lost is taken off the list', async ({ page, fake }) => {
  await fake.signIn('personal')
  let links = await fake.read<{ id: string }[]>('/me/links')
  fake.answer('GET /me/links', () => links)
  const [first] = links
  await page.goto('/me?tab=links')
  await page.getByRole('button', { name: /더 보기/ }).first().click()
  const key = `DELETE /me/links/${first!.id}`
  fake.fail(key, 'offline')
  const release = fake.hold(key)
  await page.getByRole('menuitem', { name: /삭제/ }).click()
  links = links.slice(1)
  release()
  await expect(page.getByText('링크를 삭제했어요').first()).toBeVisible()
  await expect(page.getByText('링크를 삭제하지 못했어요')).toHaveCount(0)
})

test('a calendar add whose answer was lost is called unconfirmed, and pressing again sends the same one', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?tab=activity&chip=calendar')
  await page.getByRole('button', { name: '일정 추가' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: '일정 이름' }).fill('검사 일정')
  fake.fail('POST /calendar/events', 'offline')
  await dialog.getByRole('button', { name: '일정 추가하기' }).click()
  await expect(page.getByText('연결이 끊겨서 일정이 추가됐는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
  await dialog.getByRole('button', { name: '일정 추가하기' }).click()
  await expect(dialog).toHaveCount(0)
  const [first, second] = fake.of('POST /calendar/events')
  expect(second!.key).toBe(first!.key)
})

test('a follow whose answer was lost is called unconfirmed', async ({ page, fake }) => {
  await fake.signIn('personal')
  const profile = await fake.read<Record<string, unknown>>('/profiles/u-haeun')
  fake.answer('GET /profiles/u-haeun', () => ({ ...profile, following: false }))
  await page.goto('/profiles/u-haeun')
  fake.fail('POST /users/u-haeun/follow', 'offline')
  await page.getByRole('button', { name: '팔로우', exact: true }).click()
  await expect(page.getByText('연결이 끊겨서 팔로우가 바뀌었는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
})

test('a follow whose answer was lost, and that the server has, is shown as done', async ({ page, fake }) => {
  await fake.signIn('personal')
  const profile = await fake.read<Record<string, unknown>>('/profiles/u-haeun')
  let following = false
  fake.answer('GET /profiles/u-haeun', () => ({ ...profile, following }))
  await page.goto('/profiles/u-haeun')
  const button = page.getByRole('button', { name: '팔로우', exact: true })
  await expect(button).toBeVisible()
  following = true
  fake.fail('POST /users/u-haeun/follow', 'offline')
  await button.click()
  await expect(page.getByRole('button', { name: '팔로우 취소' })).toBeVisible()
  await expect(page.getByText('연결이 끊겨서')).toHaveCount(0)
})

test('an unfollow from the list whose answer was lost is called unconfirmed', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?tab=activity&chip=follows')
  const row = page.locator('.my-row').first()
  const id = (await row.getByRole('link').getAttribute('href'))!.split('/').pop()!
  const profile = await fake.read<Record<string, unknown>>(`/profiles/${id}`)
  fake.answer(`GET /profiles/${id}`, () => ({ ...profile, following: true }))
  fake.fail(`DELETE /users/${id}/follow`, 'offline')
  await row.getByRole('button').click()
  await expect(page.getByText('연결이 끊겨서 팔로우가 바뀌었는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
})

test('a calendar edit whose answer was lost is called unconfirmed', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?tab=activity&chip=calendar')
  await page.getByRole('button', { name: '일정 추가' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: '일정 이름' }).fill('검사 일정')
  await dialog.getByRole('button', { name: '일정 추가하기' }).click()
  await page.getByRole('button', { name: '일정 메뉴' }).first().click()
  await page.getByRole('menuitem', { name: '수정하기' }).click()
  const id = 'PATCH /calendar/events/'
  const events = await fake.read<{ data: { id: string }[] } | { id: string }[]>('/calendar/events')
  for (const event of Array.isArray(events) ? events : events.data) fake.fail(`${id}${event.id}`, 'offline')
  await page.getByRole('dialog').getByRole('button', { name: '저장하기' }).click()
  await expect(page.getByText('연결이 끊겨서 일정이 수정됐는지 확인하지 못했어요. 일정을 확인해 주세요.').first()).toBeVisible()
})
