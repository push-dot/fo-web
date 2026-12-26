import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

test.use(NARROW)

for (const [name, reply] of [['comment', false], ['reply', true]] as const) {
  test(`a typed ${name} asks before a reload or going back`, async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/social')
    await page.locator('a[href="/posts/post-1"]').first().click()
    if (reply) await page.getByRole('button', { name: '답글 달기' }).first().click()
    const box = reply ? page.locator('.cm-edit textarea, .reply-box textarea, .reply-box input').first() : page.getByRole('textbox', { name: '댓글' })
    await box.fill('쓰던 댓글')
    expect(await page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))).toBe(true)
    await page.goBack()
    await page.getByRole('button', { name: '계속 쓰기' }).click()
    await expect(box).toHaveValue('쓰던 댓글')
    await page.goBack()
    await page.getByRole('button', { name: '나가기' }).click()
    await expect(page).toHaveURL(/\/social$/)
  })
}

test('a comment typed when the sign-in ran out is there after signing in', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/posts/post-2')
  const box = page.getByRole('textbox', { name: '댓글' })
  await box.fill('쓰던 댓글')
  const session = await page.evaluate(() => localStorage.getItem('push-web-session'))
  fake.fail('POST /posts/post-2/comments', 401)
  fake.fail('POST /auth/refresh', 401)
  await page.getByRole('button', { name: '보내기' }).click()
  await expect(page).toHaveURL(/\/login/)
  await page.evaluate((session) => {
    localStorage.removeItem('push-web-session-expired')
    localStorage.setItem('push-web-session', session!)
  }, session)
  await page.goto('/posts/post-2')
  await expect(box).toHaveValue('쓰던 댓글')
})

test('deleting a post with a typed comment leaves without a question', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/posts/post-me-1')
  await page.getByRole('textbox', { name: '댓글' }).fill('쓰던 댓글')
  await page.getByRole('button', { name: '더 보기' }).click()
  await page.getByRole('menuitem', { name: '삭제' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click()
  await expect(page).toHaveURL(/\/social$/)
})

test('a typed comment still asks while the post is being edited', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/jobs')
  await page.getByRole('link', { name: '소셜' }).first().click()
  await page.getByRole('button', { name: /글쓰기/ }).waitFor()
  await page.evaluate(() => {
    history.pushState({ usr: null, key: 'mine', idx: history.state.idx + 1 }, '', '/posts/post-me-1')
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
  })
  await page.getByRole('textbox', { name: '댓글' }).fill('쓰던 댓글')
  await page.getByRole('button', { name: '더 보기' }).click()
  await page.getByRole('menuitem', { name: '수정' }).click()
  await page.evaluate(() => history.back())
  await expect(page.getByText('계속 쓰기')).toBeVisible()
})
