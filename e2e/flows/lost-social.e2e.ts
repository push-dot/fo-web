import { expect, test } from '@web/testing/e2e/fake'
import { chooseFile, NARROW, PHOTO } from './steps'

test.use(NARROW)

test('a deletion whose answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/posts/post-me-1')
  await page.getByRole('button', { name: '더 보기' }).click()
  await page.getByRole('menuitem', { name: '삭제' }).click()
  fake.fail('DELETE /posts/post-me-1', 'offline')
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('연결이 끊겨서 삭제됐는지 확인하지 못했어요. 다시 눌러 주세요.')
})

test('a comment whose answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/posts/post-2')
  await page.getByRole('textbox', { name: '댓글' }).fill('검사 댓글')
  fake.fail('POST /posts/post-2/comments', 'lost')
  await page.getByRole('button', { name: '보내기' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText('연결이 끊겨서 댓글이 올라갔는지 확인하지 못했어요. 다시 눌러 주세요.')
  await page.getByRole('button', { name: '보내기' }).click()
  await expect(page.getByRole('textbox', { name: '댓글' })).toHaveValue('')
  const [first, second] = fake.of('POST /posts/post-2/comments')
  expect(second!.key).toBe(first!.key)
})

test('a block whose answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/posts/post-2')
  await page.getByRole('button', { name: '더 보기' }).click()
  await page.getByRole('menuitem', { name: '차단' }).click()
  fake.fail('POST /me/blocks', 'offline')
  await page.getByRole('dialog').getByRole('button', { name: '차단' }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('연결이 끊겨서 차단됐는지 확인하지 못했어요. 다시 눌러 주세요.')
})

test('an unblock whose answer was lost shows the list the server holds', async ({ page, fake }) => {
  await fake.signIn('personal')
  const rows = [{ user: { id: 'u-yerin', displayName: '오예린', avatarUrl: null }, createdAt: '2026-10-01T00:00:00.000Z' }]
  fake.paged('GET /me/blocks', [rows])
  await page.goto('/settings/blocked')
  fake.fail('DELETE /me/blocks/u-yerin', 'offline')
  const release = fake.hold('DELETE /me/blocks/u-yerin')
  await page.getByRole('button', { name: '차단 해제' }).click()
  rows.length = 0
  release()
  await expect(page.getByText('연결이 끊겨서 차단이 풀렸는지 확인하지 못했어요. 목록을 확인해 주세요.').first()).toBeVisible()
  await expect(page.getByRole('button', { name: '차단 해제' })).toHaveCount(0)
})

test('a member removal whose answer was lost shows the members the server holds', async ({ page, fake }) => {
  await fake.signIn('employer-pro')
  await page.goto('/employer/members')
  const remove = page.locator('.member-remove')
  await expect(remove.first()).toBeVisible()
  const before = await remove.count()
  await remove.first().click()
  const path = '/companies/me/members'
  const members = await fake.read<{ userId: string; role: string }[]>(path)
  const gone = members.find((member) => member.role === 'MEMBER')!.userId
  fake.fail(`DELETE ${path}/${gone}`, 'lost')
  await page.getByRole('dialog').getByRole('button', { name: '내보내기' }).click()
  await expect(page.getByText('연결이 끊겨서 처리됐는지 확인하지 못했어요. 목록을 확인해 주세요.').first()).toBeVisible()
  await expect(remove).toHaveCount(before - 1)
})

test('a logo change whose answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('employer')
  await page.goto('/me?tab=company')
  await expect(page.getByRole('button', { name: '로고 바꾸기' })).toBeVisible()
  fake.fail('PATCH /companies/me', 'lost')
  await chooseFile(page, page.getByRole('button', { name: '로고 바꾸기' }), PHOTO)
  await expect(page.getByText('연결이 끊겨서 로고가 바뀌었는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
})

test('a read mark whose answer was lost shows what the server holds', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/notifications')
  const all = page.getByRole('button', { name: '모두 읽음' })
  await expect(all).toBeEnabled()
  fake.fail('POST /me/notifications/read', 'lost')
  await all.click()
  await expect(page.getByText('연결이 끊겨서 읽음으로 바뀌었는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
  await expect(all).toBeDisabled()
})

test('a switch for AI data whose answer was lost shows what the server holds', async ({ page, fake }) => {
  await fake.signIn('personal')
  const consent = await fake.read<Record<string, unknown>>('/me/consents')
  let referenceData = true
  fake.answer('GET /me/consents', () => ({ ...consent, referenceData }))
  await page.goto('/settings')
  const reference = page.getByRole('switch', { name: /참고/ })
  await expect(reference).toBeChecked()
  fake.fail('PUT /me/consents', 'offline')
  const release = fake.hold('PUT /me/consents')
  await reference.click()
  referenceData = false
  release()
  await expect(reference).not.toBeChecked()
  await expect(page.getByText('바꾸지 못했어요')).toHaveCount(0)
})

test('a written post asks before a reload or going back', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/jobs')
  await page.getByRole('link', { name: '소셜' }).first().click()
  await page.getByRole('button', { name: /글쓰기/ }).click()
  await page.getByRole('dialog').getByRole('textbox', { name: '내용' }).fill('쓰던 글')
  const asked = page.waitForEvent('dialog')
  void page.evaluate(() => location.reload())
  await (await asked).dismiss()
  await page.evaluate(() => history.back())
  await expect(page.getByText('쓰던 글')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(2)
})
