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
