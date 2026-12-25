import type { Api } from '../api'
import { expect, test } from '../fake'
import { failsOnceThenSends, NARROW } from './steps'

test.describe('writing', () => {
  test.use(NARROW)
  test('a post keeps its text through a failure and is sent once', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/social')
    await page.getByRole('button', { name: /글쓰기/ }).click()
    const sheet = page.getByRole('dialog')
    const title = sheet.getByRole('textbox', { name: '제목' })
    const body = sheet.getByRole('textbox', { name: '내용' })
    await sheet.getByRole('combobox', { name: '카테고리' }).selectOption({ index: 1 })
    await title.fill('자동 실행 제목')
    await body.fill('자동 실행 본문')
    await failsOnceThenSends(page, fake, {
      key: 'POST /posts',
      button: sheet.getByRole('button', { name: '올리기' }),
      fault: 422,
      kept: [[title, '자동 실행 제목'], [body, '자동 실행 본문']],
    })
    expect(fake.of('POST /posts')[0]!.body).toMatchObject({
      title: '자동 실행 제목',
      body: '자동 실행 본문',
      imageKeys: [],
    } satisfies Partial<Parameters<Api['posts']['create']>[0]>)
  })

  test('a comment survives a session that ran out while writing', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/posts/post-2')
    const comment = page.getByRole('textbox', { name: '댓글' })
    await comment.fill('잘 읽었어요')
    fake.fail('POST /posts/post-2/comments', 401)
    await page.getByRole('button', { name: '보내기' }).click()
    await expect.poll(() => fake.of('POST /posts/post-2/comments').length).toBe(2)
    expect(fake.of('POST /auth/refresh')).toHaveLength(1)
    expect(fake.of('POST /posts/post-2/comments')[1]!.body).toEqual({ body: '잘 읽었어요' })
    await expect(page.getByText('잘 읽었어요')).toBeVisible()
  })

  test('a comment keeps its text through a failure and is sent once', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/posts/post-2')
    const comment = page.getByRole('textbox', { name: '댓글' })
    await comment.fill('저도 궁금해요')
    await failsOnceThenSends(page, fake, {
      key: 'POST /posts/post-2/comments',
      button: page.getByRole('button', { name: '보내기' }),
      fault: 'offline',
      says: '댓글을 올리지 못했어요',
      kept: [[comment, '저도 궁금해요']],
    })
  })
})
