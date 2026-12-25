import { expect, test } from '../fake'

test('saving a profile sends only what was changed, so a newer change elsewhere stays', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  await page.locator('.mp-edit textarea').fill('검사 소개')
  await page.getByRole('button', { name: '저장' }).click()
  await expect.poll(() => fake.of('PATCH /me/profile').length).toBe(1)
  expect(fake.of('PATCH /me/profile')[0]!.body).toEqual({ intro: '검사 소개' })
})

test('a skill list changed elsewhere is said before it is replaced', async ({ page, fake }) => {
  await fake.signIn('personal')
  const mine = await fake.read<{ skills: string[] }>('/me/profile')
  let skills = mine.skills
  fake.answer('GET /me/profile', () => ({ ...mine, skills }))
  await page.goto('/me?edit=1')
  await page.getByRole('button', { name: `${mine.skills[0]} 빼기` }).click()
  skills = [...mine.skills, '다른 탭에서 더한 기술']
  const save = page.getByRole('button', { name: '저장' })
  await save.click()
  await expect(page.getByText('다른 곳에서 먼저 바뀌었어요. 한 번 더 저장해 주세요.')).toBeVisible()
  expect(fake.of('PATCH /me/profile')).toHaveLength(0)
  await save.click()
  await expect.poll(() => fake.of('PATCH /me/profile').length).toBe(1)
})

test('a draft kept over a cut session brings back only what was typed, and still warns about a list', async ({ page, fake }) => {
  await fake.signIn('personal')
  const mine = await fake.read<{ userId: string; headline: string; skills: string[] }>('/me/profile')
  let now = mine
  fake.answer('GET /me/profile', () => now)
  await page.goto('/me?edit=1')
  const session = await page.evaluate(() => localStorage.getItem('push-web-session'))
  await page.getByRole('button', { name: `${mine.skills[0]} 빼기` }).click()
  fake.fail('GET /me/profile', 401)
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
  await expect(page.getByText('다른 곳에서 먼저 바뀌었어요. 한 번 더 저장해 주세요.')).toBeVisible()
  await save.click()
  await expect.poll(() => fake.of('PATCH /me/profile').length).toBe(1)
  expect(fake.of('PATCH /me/profile')[0]!.body).toEqual({ skills: mine.skills.slice(1) })

  await page.evaluate(([key, value]) => sessionStorage.setItem(key!, value!), [key, JSON.stringify({ ...mine, headline: '예전 초안' })])
  await page.goto('/me?edit=1')
  await expect(page.locator('input[value="예전 초안"]')).toBeVisible()
})
