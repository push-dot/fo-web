import { expect, test } from '@web/testing/e2e/fake'

test('saving a profile sends only what was changed, so a newer change elsewhere stays', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  await page.locator('.mp-edit textarea').fill('검사 소개')
  await page.getByRole('button', { name: '저장' }).click()
  await expect.poll(() => fake.of('PATCH /me/profile').length).toBe(1)
  expect(fake.of('PATCH /me/profile')[0]!.body).toEqual({ intro: '검사 소개', expectedUpdatedAt: expect.any(String) })
})

const SENTENCE = '다른 곳에서 먼저 바뀌었어요. 한 번 더 저장해 주세요.'
type Mine = { userId: string; headline: string; skills: string[]; updatedAt: string }

test('a change elsewhere to an untouched field is saved over without a question', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  await page.locator('.mp-edit textarea').fill('검사 소개')
  await fake.write('/me/profile', { headline: '다른 곳에서 바꾼 한 줄' })
  const now = await fake.read<Mine>('/me/profile')
  await page.getByRole('button', { name: '저장' }).click()
  await expect(page.getByText('프로필을 저장했어요').first()).toBeVisible()
  expect(fake.of('PATCH /me/profile')).toHaveLength(2)
  expect(fake.of('PATCH /me/profile')[1]!.body).toEqual({ intro: '검사 소개', expectedUpdatedAt: now.updatedAt })
  expect((await fake.read<Mine>('/me/profile')).headline).toBe('다른 곳에서 바꾼 한 줄')
})

test('the same field changed elsewhere keeps what was typed and the second press replaces it', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  const intro = page.locator('.mp-edit textarea')
  await intro.fill('내가 쓴 소개')
  await fake.write('/me/profile', { intro: '다른 곳의 소개' })
  const now = await fake.read<Mine>('/me/profile')
  const save = page.getByRole('button', { name: '저장' })
  await save.click()
  await expect(page.getByText(SENTENCE).first()).toBeVisible()
  await expect(intro).toHaveValue('내가 쓴 소개')
  await save.click()
  await expect(page.getByText('프로필을 저장했어요').first()).toBeVisible()
  expect(fake.of('PATCH /me/profile').map((sent) => sent.body)).toHaveLength(2)
  expect(fake.of('PATCH /me/profile')[1]!.body).toEqual({ intro: '내가 쓴 소개', expectedUpdatedAt: now.updatedAt })
})

test('a second press after a lost answer does not say it changed elsewhere', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  await page.locator('.mp-edit textarea').fill('검사 소개')
  fake.fail('PATCH /me/profile', 'lost')
  const save = page.getByRole('button', { name: '저장' })
  await save.click()
  await expect(page.getByText('연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
  await save.click()
  await expect(page.getByText('프로필을 저장했어요').first()).toBeVisible()
  await expect(page.getByText(SENTENCE)).toHaveCount(0)
})

test('an API without updatedAt saves as before and still says a changed skill list', async ({ page, fake }) => {
  await fake.signIn('personal')
  const { updatedAt: _, ...mine } = await fake.read<Mine>('/me/profile')
  let skills = mine.skills
  fake.answer('GET /me/profile', () => ({ ...mine, skills }))
  await page.goto('/me?edit=1')
  await page.getByRole('button', { name: `${mine.skills[0]} 빼기` }).click()
  skills = [...mine.skills, '다른 탭에서 더한 기술']
  const save = page.getByRole('button', { name: '저장' })
  await save.click()
  await expect(page.getByText(SENTENCE).first()).toBeVisible()
  expect(fake.of('PATCH /me/profile')).toHaveLength(0)
  await save.click()
  await expect.poll(() => fake.of('PATCH /me/profile').length).toBe(1)
  expect(fake.of('PATCH /me/profile')[0]!.body).toEqual({ skills: mine.skills.slice(1) })
})

test('a draft kept over a cut session brings back only what was typed, and still warns about a list', async ({ page, fake }) => {
  await fake.signIn('personal')
  const mine = await fake.read<{ userId: string; headline: string; skills: string[] }>('/me/profile')
  let now = mine
  fake.answer('GET /me/profile', () => now)
  await page.goto('/me?edit=1')
  const session = await page.evaluate(() => localStorage.getItem('push-web-session'))
  await page.getByRole('button', { name: `${mine.skills[0]} 빼기` }).click()
  fake.fail('PATCH /me/profile', 401)
  fake.fail('POST /auth/refresh', 401)
  await page.getByRole('button', { name: '저장' }).click()
  await expect(page).toHaveURL(/\/login/)
  const key = `push-unsaved:${mine.userId}:profile`
  const kept = await page.evaluate((key) => sessionStorage.getItem(key), key)
  expect(JSON.parse(kept!)).toEqual({ changes: { skills: mine.skills.slice(1) }, based: { skills: mine.skills } })

  now = { ...mine, headline: '다른 곳에서 바꾼 한 줄', skills: [...mine.skills, '다른 탭에서 더한 기술'] }
  await page.evaluate((session) => {
    localStorage.removeItem('push-web-session-expired')
    localStorage.setItem('push-web-session', session!)
  }, session)
  await page.goto('/me?edit=1')
  const save = page.getByRole('button', { name: '저장' })
  await save.click()
  await expect(page.getByText('다른 곳에서 먼저 바뀌었어요. 한 번 더 저장해 주세요.').first()).toBeVisible()
  await save.click()
  await expect.poll(() => fake.of('PATCH /me/profile').length).toBe(2)
  expect(fake.of('PATCH /me/profile')[1]!.body).toEqual({ skills: mine.skills.slice(1), expectedUpdatedAt: expect.any(String) })

  await page.evaluate(([key, value]) => sessionStorage.setItem(key!, value!), [key, JSON.stringify({ ...mine, headline: '예전 초안' })])
  await page.goto('/me?edit=1')
  await expect(page.locator('input[value="예전 초안"]')).toBeVisible()
})

test('a name of only spaces says at the field why 저장 is off', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  const name = page.getByRole('textbox', { name: /^이름/ })
  await name.fill('   ')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert').filter({ hasText: '이름을 입력해 주세요.' })).toBeVisible()
  await expect(page.getByRole('button', { name: '저장' })).toBeDisabled()
})
