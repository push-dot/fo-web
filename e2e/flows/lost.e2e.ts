import { expect, test } from '@web/testing/e2e/fake'

test('a registration whose answer was half lost is finished by pressing again', async ({ page, fake }) => {
  await fake.signIn('employer')
  const company = await fake.read<Record<string, unknown>>('/companies/me')
  fake.answer('POST /companies/verify', () => company)
  await page.goto('/privacy')
  await page.locator('h1').first().waitFor()
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('push-web-session')!) as { user: { companyId: string | null } }
    session.user.companyId = null
    localStorage.setItem('push-web-session', JSON.stringify(session))
  })
  await page.goto('/employer/verify')
  await page.getByLabel('상호').fill('검사 상호')
  await page.getByLabel('사업자등록번호').fill('0000000000')
  await page.getByLabel('대표자').fill('검사 대표')
  await page.getByLabel('개업').fill('20200101')

  fake.fail('GET /auth/me', 'offline')
  const submit = page.locator('form button[type=submit]')
  await submit.click()
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText('지금은 확인하지 못했어요. 잠시 뒤에 다시 해 주세요.')
  await submit.click()
  await expect(submit).toHaveCount(0)
  expect(fake.of('POST /companies/verify')).toHaveLength(1)
})

test('a message whose answer was lost is not sent twice by pressing again', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/offers/offer-1')
  const box = page.getByRole('textbox', { name: '메시지' })
  await box.fill('검사 메시지')
  fake.fail('POST /me/offers/offer-1/messages', 'offline')
  await box.press('Enter')
  await expect(page.getByText('연결이 끊겨서 메시지가 갔는지 확인하지 못했어요. 대화를 확인하고 다시 보내 주세요.').first()).toBeVisible()
  await box.press('Enter')
  await expect(box).toHaveValue('')
  const [first, second] = fake.of('POST /me/offers/offer-1/messages')
  expect(second!.key).toBe(first!.key)
})

test('a declined offer whose answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('personal')
  const offer = await fake.read<Record<string, unknown>>('/me/offers/offer-1')
  let status = 'SENT'
  fake.answer('GET /me/offers/offer-1', () => ({ ...offer, status }))
  await page.goto('/offers/offer-1')
  fake.fail('POST /me/offers/offer-1/decline', 'offline')
  const release = fake.hold('POST /me/offers/offer-1/decline')
  await page.getByRole('button', { name: '거절' }).click()
  status = 'DECLINED'
  release()
  await expect(page.getByText('제안을 거절했어요').last()).toBeVisible()
  await expect(page.getByText('잠시 뒤에 다시 시도해 주세요.')).toHaveCount(0)
})

test('a switch whose save was answered too late shows what the server holds', async ({ page, fake }) => {
  await fake.signIn('personal')
  const settings = await fake.read<Record<string, unknown>>('/me/settings')
  let notifyDeadline = true
  fake.answer('GET /me/settings', () => ({ ...settings, notifyDeadline }))
  await page.goto('/settings')
  const first = page.getByRole('switch').first()
  await expect(first).toBeChecked()
  fake.fail('PATCH /me/settings', 'offline')
  const release = fake.hold('PATCH /me/settings')
  await first.click()
  notifyDeadline = false
  release()
  await expect(first).not.toBeChecked()
  await expect(page.getByText('설정을 저장하지 못했어요')).toHaveCount(0)
})

test('an upload whose answer was lost shows the file that arrived', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [first] = await fake.read<Record<string, unknown>[]>('/sources')
  const files: unknown[] = []
  fake.answer('GET /sources', () => files)
  await page.goto('/me?tab=documents')
  await expect(page.getByRole('button', { name: '파일 등록' })).toBeVisible()
  fake.fail('POST /sources', 'offline')
  const release = fake.hold('POST /sources')
  await page.locator('input[type=file]').setInputFiles({ name: '도착.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') })
  files.push({ ...first, id: 'arrived', fileName: '도착.pdf', origin: 'UPLOAD' })
  release()
  await expect(page.getByRole('button', { name: /도착.*더 보기/ })).toBeVisible()
})

test('a delete whose answer was lost is not called a failure', async ({ page, fake }) => {
  await fake.signIn('personal')
  const [first] = await fake.read<Record<string, unknown>[]>('/sources')
  let files: unknown[] = [{ ...first, id: 'gone', fileName: '지움.pdf', origin: 'UPLOAD' }]
  fake.answer('GET /sources', () => files)
  await page.clock.install()
  await page.goto('/me?tab=documents')
  await page.getByRole('button', { name: /지움.*더 보기/ }).click()
  await page.getByRole('menuitem', { name: '서류 삭제하기' }).click()
  fake.fail('DELETE /sources/gone', 'offline')
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click()
  files = []
  await page.clock.fastForward(10_000)
  await expect.poll(() => fake.of('DELETE /sources/gone').length).toBe(1)
  await expect(page.getByRole('button', { name: /지움/ })).toHaveCount(0)
  await expect(page.getByText('서류를 삭제하지 못했어요')).toHaveCount(0)
})

test('a profile save and a link whose answer was lost say so, and a second press makes one link', async ({ page, fake }) => {
  await fake.signIn('personal')
  await page.goto('/me?edit=1')
  const intro = page.locator('.mp-edit textarea')
  await intro.fill('검사 소개')
  fake.fail('PATCH /me/profile', 'lost')
  await page.getByRole('button', { name: '저장' }).click()
  await expect(page.getByText('연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
  await expect(intro).toHaveValue('검사 소개')

  const links = () => fake.read<{ url: string }[]>('/me/links')
  const before = (await links()).length
  await page.goto('/me?tab=links')
  await page.getByRole('button', { name: '링크 추가' }).first().click()
  const address = page.getByRole('dialog').getByRole('textbox')
  await address.fill('https://example.com/lost')
  fake.fail('POST /me/links', 'lost')
  const add = page.getByRole('dialog').locator('button[type=submit]')
  await add.click()
  await expect(page.getByText('연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
  await expect(address).toHaveValue('https://example.com/lost')
  await add.click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await links()).toHaveLength(before + 1)
})

test('a first offer whose answer was lost says so, and a second press makes one offer', async ({ page, fake }) => {
  const sent = async () => {
    await fake.signIn('personal')
    return fake.read<unknown[]>('/me/offers?box=sent')
  }
  const before = (await sent()).length
  await fake.signIn('employer')
  const [person] = await fake.read<{ userId: string }[]>('/profiles')
  await page.goto(`/profiles/${person!.userId}`)
  await page.getByRole('button', { name: '제안하기' }).click()
  const message = page.getByRole('textbox', { name: '메시지' })
  await message.fill('검사 제안')
  const key = `POST /profiles/${person!.userId}/offer`
  fake.fail(key, 'lost')
  const send = page.getByRole('button', { name: '제안 보내기' })
  await send.click()
  await expect(page.getByText('연결이 끊겨서 제안이 갔는지 확인하지 못했어요. 다시 눌러도 한 번만 보내요.')).toBeVisible()
  await expect(message).toHaveValue('검사 제안')
  await send.click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const [first, second] = fake.of(key)
  expect(second!.key).toBe(first!.key)
  expect(await sent()).toHaveLength(before + 1)
})

test('a chat that could not be read is read again when another read works', async ({ page, fake }) => {
  await fake.signIn('employer')
  const [conversation] = await fake.read<{ id: string }[]>('/conversations')
  const read = `GET /conversations/${conversation!.id}/messages`
  for (let i = 0; i < 6; i++) fake.fail(read, 'offline')
  await page.goto(`/employer/chat/${conversation!.id}`)
  await page.getByRole('button', { name: '확인하고 시작하기' }).click()
  const failed = page.getByText('대화를 불러오지 못했어요')
  await expect(failed).toBeVisible({ timeout: 30_000 })
  fake.restore(read)
  await page.getByRole('button', { name: '대화 이름 바꾸기' }).first().click()
  await page.getByRole('textbox', { name: '대화 이름' }).fill('검사 이름')
  await page.getByRole('button', { name: '저장' }).click()
  await expect(failed).toHaveCount(0)
})
