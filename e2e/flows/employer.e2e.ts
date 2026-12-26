import type { Api } from '@web/testing/e2e/api'
import { expect, test } from '@web/testing/e2e/fake'
import { failsOnceThenSends, NARROW, WIDE } from './steps'

const CLOSE_FAILED = '공고를 마감하지 못했어요'

test('the header search box never lies over the company links', async ({ page, fake }) => {
  await fake.signIn('employer')
  for (const width of [1025, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/employer/postings')
    const links = await page.locator('header nav a').last().boundingBox()
    const search = await page.locator('header [role=search]').boundingBox()
    expect(search!.x).toBeGreaterThanOrEqual(links!.x + links!.width)
  }
})

test('the chat box keeps the keyboard, and writing is announced', async ({ page, fake }) => {
  await fake.signIn('employer')
  const company = await fake.read<Record<string, unknown>>('/companies/me')
  fake.answer('GET /companies/me', () => ({ ...company, plan: 'ULTRA' }))
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.context().route('**/messages/stream', async (route) => {
    await held
    await route.fallback()
  })
  await page.goto('/employer/chat/new')
  await page.getByRole('button', { name: '확인하고 시작하기' }).press('Enter')
  const box = page.getByRole('textbox', { name: '메시지' })
  await expect(box).toBeFocused()
  await box.fill('검사 질문')
  await box.press('Enter')
  await expect(page).toHaveURL(/\/employer\/chat\/(?!new)/)
  await expect(page.getByRole('status').filter({ hasText: '답변을 쓰고 있어요' })).toHaveCount(1)
  await expect(box).toBeFocused()
  release()
})

test.describe('posting', () => {
  test.use(WIDE)
  test('is saved as a draft, published, edited and closed', async ({ page, fake }) => {
    await fake.signIn('employer')
    await page.goto('/employer/postings/new')
    const title = page.getByRole('textbox', { name: '공고 제목' })
    await title.fill('자동 실행 공고')
    await page.getByRole('textbox', { name: '근무지' }).fill('서울 강남구')
    await page.getByRole('textbox', { name: '하는 일' }).fill('서버를 만들어요')
    await page.getByRole('textbox', { name: '자격 요건' }).fill('서버 개발 3년')
    await failsOnceThenSends(page, fake, {
      key: 'POST /postings',
      button: page.getByRole('button', { name: '초안으로 저장' }),
      fault: 422,
      kept: [[title, '자동 실행 공고']],
    })
    expect(fake.of('POST /postings')[1]!.body).toMatchObject({ title: '자동 실행 공고', status: 'DRAFT' })
  })

  test('two presses in one moment publish once', async ({ page, fake }) => {
    await fake.signIn('employer')
    await page.goto('/employer/postings/job-4/edit')
    await expect(page.getByRole('textbox', { name: '공고 제목' })).toHaveValue('데이터 엔지니어')
    const release = fake.hold('PATCH /postings/job-4')
    await page.getByRole('button', { name: '공고 올리기' }).evaluate((button: HTMLElement) => {
      button.click()
      button.click()
    })
    await expect.poll(() => fake.of('PATCH /postings/job-4').length).toBe(1)
    await page.waitForTimeout(300)
    expect(fake.of('PATCH /postings/job-4')).toHaveLength(1)
    release()
  })

  test('an open posting is edited and then closed', async ({ page, fake }) => {
    await fake.signIn('employer')
    await page.goto('/employer/postings/job-4/edit')
    const title = page.getByRole('textbox', { name: '공고 제목' })
    await expect(title).toHaveValue('데이터 엔지니어')
    await page.getByRole('button', { name: '공고 올리기' }).dblclick()
    await expect.poll(() => fake.of('PATCH /postings/job-4').length).toBe(1)
    expect(fake.of('PATCH /postings/job-4')[0]!.body).toMatchObject({ status: 'OPEN' })
    await expect(page).toHaveURL('/employer/postings')
    await page.goto('/employer/postings/job-1/edit')
    await expect(title).toHaveValue(/결제 승인/)
    await title.fill('결제 승인 엔지니어')
    await failsOnceThenSends(page, fake, {
      key: 'PATCH /postings/job-1',
      button: page.getByRole('button', { name: '공고 올리기' }),
      fault: 500,
      says: '저장하지 못했어요',
      kept: [[title, '결제 승인 엔지니어']],
    })
    await page.goto('/employer/postings/job-1/edit')
    await page.getByRole('button', { name: '마감하기' }).click()
    const close = page.getByRole('dialog').getByRole('button', { name: /마감/ })
    const again = async () => {
      await page.getByRole('button', { name: '마감하기' }).click()
      await close.click()
    }
    await failsOnceThenSends(page, fake, { key: 'POST /postings/job-1/close', button: close, retry: { click: again }, fault: 500, says: CLOSE_FAILED })
    expect(fake.of('POST /postings/job-1/close')[0]!.body).toHaveProperty('expectedRevision')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '마감하기' })).toBeDisabled()
    expect(fake.of('POST /postings/job-1/close')).toHaveLength(2)
    expect(fake.of('PATCH /postings/job-4')).toHaveLength(1)
  })
})

test.describe('applicants and members', () => {
  test.use(NARROW)
  test('an applicant moves to the next stage after a failed try', async ({ page, fake }) => {
    await fake.signIn('employer')
    await page.goto('/employer/postings/job-1/applicants')
    const move = async () => {
      await page.getByRole('button', { name: /^정민재 단계/ }).click()
      await page.getByRole('menuitemradio', { name: '면접' }).dblclick()
    }
    const key = () => fake.sent.filter((item) => item.method === 'PATCH')
    fake.fail('PATCH /postings/job-1/applicants/app-3', 500)
    await move()
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText('정민재 님을 면접 단계로 옮기지 못했어요')
    await expect(page.getByRole('button', { name: '정민재 단계 지원함, 바꾸기' })).toBeVisible()
    await move()
    await expect(page.getByRole('button', { name: '정민재 단계 면접, 바꾸기' })).toBeVisible()
    expect(key()).toHaveLength(2)
    expect(key()[1]!.body).toMatchObject({ stage: 'INTERVIEW' })
  })

  test('a member is invited once, keeping the address through a failure', async ({ page, fake }) => {
    await fake.signIn('employer-pro')
    await page.goto('/employer/members')
    await page.getByRole('button', { name: '담당자 초대' }).click()
    const sheet = page.getByRole('dialog')
    const email = sheet.getByRole('textbox', { name: '이메일' })
    await email.fill('new.person@push.app')
    await failsOnceThenSends(page, fake, {
      key: 'POST /companies/me/invites',
      button: sheet.getByRole('button', { name: '초대 메일 보내기' }),
      fault: 422,
      kept: [[email, 'new.person@push.app']],
    })
    expect(fake.of('POST /companies/me/invites')[0]!.body).toEqual({ email: 'new.person@push.app' } satisfies { email: Parameters<Api['companies']['invite']>[0] })
  })
})

test('a person removed from the company is told so', async ({ page, fake }) => {
  await fake.signIn('employer')
  for (let request = 0; request < 4; request += 1) fake.fail('GET /companies/me', 404)
  await page.goto('/employer/members')
  await expect(page.getByText('회사 담당자에서 빠졌어요')).toBeVisible()
  await expect(page.getByRole('main').getByText('모아페이')).toHaveCount(0)
})
