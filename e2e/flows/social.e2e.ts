import type { Api } from '@web/testing/e2e/api'
import { expect, test } from '@web/testing/e2e/fake'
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
      says: '댓글이 올라갔는지 확인하지 못했어요',
      kept: [[comment, '저도 궁금해요']],
    })
  })
})

test.describe('deleting what one wrote', () => {
  test.use(NARROW)
  test('asks first, sends once, says why it failed and keeps the place of a replied comment', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/social')
    await page.getByRole('button', { name: /글쓰기/ }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('combobox', { name: '카테고리' }).selectOption({ index: 1 })
    await sheet.getByRole('textbox', { name: '제목' }).fill('지울 글')
    await sheet.getByRole('textbox', { name: '내용' }).fill('지울 본문')
    await sheet.getByRole('button', { name: '올리기' }).click()
    await page.getByRole('link', { name: /지울 글/ }).click()

    const comment = page.getByRole('textbox', { name: '댓글' })
    await comment.fill('첫 댓글')
    await page.getByRole('button', { name: '보내기' }).click()
    await page.getByRole('button', { name: '답글 달기' }).click()
    await page.getByRole('textbox', { name: /답글/ }).fill('답글이에요')
    await page.getByRole('button', { name: '답글 달기' }).last().click()
    await expect(page.getByText('답글이에요')).toBeVisible()

    const id = new URL(page.url()).pathname.split('/').pop()
    await page.getByRole('button', { name: '첫 댓글 댓글 메뉴' }).click()
    await page.getByRole('menuitem', { name: '삭제하기' }).click()
    const ask = page.getByRole('dialog', { name: '댓글을 삭제할까요?' })
    const sent = () => fake.sent.filter((item) => item.method === 'DELETE')
    expect(sent()).toHaveLength(0)
    const key = `DELETE /posts/${id}/comments/`
    await ask.getByRole('button', { name: '삭제하기' }).dblclick()
    await expect(page.getByText('삭제된 댓글이에요')).toBeVisible()
    expect(sent()).toHaveLength(1)
    expect(`${sent()[0]!.method} ${sent()[0]!.path}`.startsWith(key)).toBe(true)
    await expect(page.getByText('답글이에요')).toBeVisible()

    fake.fail(`DELETE /posts/${id}`, 403)
    await page.getByRole('button', { name: '더 보기', exact: true }).first().click()
    await page.getByRole('menuitem', { name: '삭제하기' }).click()
    const post = page.getByRole('dialog', { name: '글을 삭제할까요?' })
    await post.getByRole('button', { name: '삭제하기' }).click()
    await expect(post.getByRole('alert')).toContainText('내가 쓴 글만 삭제할 수 있어요')
    await post.getByRole('button', { name: '삭제하기' }).click()
    await expect(page).toHaveURL(/\/social$/)
    await expect(page.getByRole('link', { name: /지울 글/ })).toHaveCount(0)
  })
})

test('a post sent without a category moves to the category', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/social')
  await page.getByRole('button', { name: /글쓰기/ }).filter({ visible: true }).first().press('Enter')
  const dialog = page.getByRole('dialog', { name: '글쓰기' })
  await dialog.getByRole('button', { name: '올리기' }).press('Enter')
  await expect(dialog.getByRole('combobox')).toBeFocused()
  expect(fake.of('POST /posts')).toHaveLength(0)
})
