import type { Api, Contact, PostingDetail } from '@web/testing/e2e/api'
import { expect, test } from '@web/testing/e2e/fake'
import { chooseFile, failsOnceThenSends, NARROW, PHOTO, WIDE } from './steps'

test.describe('applying', () => {
  test.use(NARROW)
  test('sends the chosen document once and retries after a failure', async ({ page, fake }) => {
    await fake.signIn('personal')
    const id = '7b1c0e4a-5d2f-4a8b-9c3e-1f2a3b4c5d6e'
    const listed = await fake.read<PostingDetail>('/postings/p2')
    fake.answer<PostingDetail>(`GET /postings/${id}`, () => ({ ...listed, id }))
    fake.answer<Contact>('GET /me/contact', () => ({ phone: '010-0000-0000', email: 'me@push.app', loginEmail: 'me@push.app' }))
    await page.goto(`/postings/${id}`)
    await page.getByRole('button', { name: '지원하기' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('checkbox', { name: /서버 개발자 이력서/ }).check()
    await sheet.getByText('[필수] 지원 정보를 기업에 제공하는 데 동의해요').click()
    await failsOnceThenSends(page, fake, {
      key: `POST /postings/${id}/apply`,
      button: sheet.getByRole('button', { name: /지원하기$/ }),
      retry: sheet.getByRole('button', { name: '다시 보내기' }),
      fault: 422,
    })
    expect(fake.of(`POST /postings/${id}/apply`)[0]!.body).toMatchObject({
      documentIds: expect.arrayContaining([expect.any(String)]),
      companyConsent: { agreed: true },
    } satisfies { documentIds: unknown; companyConsent: Partial<NonNullable<Parameters<Api['postings']['apply']>[3]>> })
  })
})

test.describe('a late profile', () => {
  test.use(NARROW)
  test('moves no document under the finger', async ({ page, fake }) => {
    await fake.signIn('personal')
    const id = '7b1c0e4a-5d2f-4a8b-9c3e-1f2a3b4c5d6e'
    const listed = await fake.read<PostingDetail>('/postings/p2')
    fake.answer<PostingDetail>(`GET /postings/${id}`, () => ({ ...listed, id }))
    fake.answer<Contact>('GET /me/contact', () => ({ phone: '010-0000-0000', email: 'me@push.app', loginEmail: 'me@push.app' }))
    const release = fake.hold('GET /me/profile')
    await page.goto(`/postings/${id}`)
    const listedSources = page.waitForResponse((response) => response.url().includes('/sources') && response.request().method() === 'GET')
    await page.getByRole('button', { name: '지원하기' }).click()
    const row = page.getByRole('dialog').getByRole('checkbox', { name: /서버 개발자 이력서/ })
    await listedSources
    await expect(page.getByRole('dialog').locator('.skeleton-block')).toBeVisible()
    await expect(row).toHaveCount(0)
    release()
    await expect(row).toBeVisible()
  })
})

test.describe('profile', () => {
  test.use(WIDE)
  test('saves the text and the new photo, keeping both through a failure', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me')
    await page.getByRole('button', { name: '기본 정보 편집' }).click()
    const headline = page.getByRole('textbox', { name: '한 줄 소개' })
    await headline.fill('결제를 만드는 개발자')
    await chooseFile(page, page.getByRole('button', { name: '사진 바꾸기' }), PHOTO)
    await failsOnceThenSends(page, fake, {
      key: 'PATCH /me/profile',
      button: page.getByRole('button', { name: '저장', exact: true }),
      fault: 500,
      says: '저장하지 못했어요',
      kept: [[headline, '결제를 만드는 개발자']],
    })
    expect(fake.of('PATCH /me/profile')[0]!.body).toMatchObject({ headline: '결제를 만드는 개발자' })
    expect(fake.of('PATCH /me/profile')[0]!.body).toHaveProperty('avatarKey')
  })
})

test.describe('links and documents', () => {
  test.use(NARROW)
  test('a link is added once, keeps its text through no network, and is deleted', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me?tab=links')
    await page.getByRole('button', { name: '링크 추가' }).click()
    const sheet = page.getByRole('dialog')
    const url = sheet.getByRole('textbox', { name: '링크' })
    await url.fill('https://example.com/e2e-note')
    await failsOnceThenSends(page, fake, {
      key: 'POST /me/links',
      button: sheet.getByRole('button', { name: '추가', exact: true }),
      fault: 'offline',
      says: '연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.',
      kept: [[url, 'https://example.com/e2e-note']],
    })
    expect(fake.of('POST /me/links')[0]!.body).toMatchObject({ url: 'https://example.com/e2e-note' })
    await page.getByRole('button', { name: 'seojun-kim 더 보기' }).click()
    await page.getByRole('menuitem', { name: '삭제하기' }).click()
    await expect.poll(() => fake.sent.filter((item) => item.method === 'DELETE').length).toBe(1)
    await expect(page.getByRole('button', { name: 'seojun-kim 더 보기' })).toHaveCount(0)
  })

  test('a document is uploaded once and deleted', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/me?tab=documents')
    const file = { name: 'e2e-resume.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 e2e') }
    fake.fail('POST /sources', 500)
    await chooseFile(page, page.getByRole('button', { name: '파일 올리기' }), file)
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText('파일을 올리지 못했어요. 잠시 후 다시 시도해 주세요.')
    await chooseFile(page, page.getByRole('button', { name: '파일 올리기' }), file)
    await expect.poll(() => fake.of('POST /sources').length).toBe(2)
    expect(fake.of('POST /sources')[1]!.text).toContain('filename="e2e-resume.pdf"')
    await page.getByRole('button', { name: '포트폴리오_결제시스템 더 보기' }).click()
    await page.getByRole('menuitem', { name: '삭제하기' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /삭제/ }).last().dblclick()
    await expect(page.getByRole('button', { name: '포트폴리오_결제시스템 더 보기' })).toHaveCount(0)
    await expect.poll(() => fake.sent.filter((item) => item.method === 'DELETE' || item.path.endsWith('/archive')).length, { timeout: 15_000 }).toBe(1)
  })
})

test.describe('settings switch', () => {
  test.use(WIDE)
  test('goes back when saving fails and stays when it works', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/settings')
    const offers = page.getByRole('switch', { name: '제안 받음' })
    await expect(offers).toBeChecked()
    fake.fail('PATCH /me/settings', 500)
    await offers.click()
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText('설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
    await expect(offers).toBeChecked()
    const release = fake.hold('PATCH /me/settings')
    await offers.dblclick()
    release()
    await expect(offers).not.toBeChecked()
    expect(fake.of('PATCH /me/settings')).toHaveLength(2)
    const body = fake.of('PATCH /me/settings')[1]!.body as Parameters<Api['me']['updateSettings']>[0]
    expect(JSON.stringify(body)).toContain('false')
  })
})

test('every button of the profile bar lies inside a phone screen', async ({ page, fake }) => {
  await fake.signIn('personal')
  const profile = await fake.read<Record<string, unknown>>('/profiles/dev')
  fake.answer('GET /profiles/dev', () => ({ ...profile, following: true, offered: false }))
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 })
    await page.goto('/profiles/dev')
    const buttons = page.locator('.profile-cta button')
    await expect(buttons).toHaveCount(4)
    for (const button of await buttons.all()) {
      const box = (await button.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      expect(Math.round(Math.min(box.width, box.height))).toBeGreaterThanOrEqual(44)
    }
  }
})
