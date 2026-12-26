import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth

const COPY = {
  copy: 'KEPT',
  sentAt: '2026-12-01T00:00:00Z',
  documents: [{ id: 'd1', title: '보낸 이력서', kind: null, content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '<b>보낸 내용</b>' }] }] }) }],
  files: [{ id: 'f1', fileName: '포트폴리오.pdf', mimeType: 'application/pdf', size: 10, pageCount: 2 }],
  profile: null,
  contact: { displayName: '검사', email: 'delivered+view@resend.dev' },
}

test.describe('a person’s own application', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  test('opens from the list, shows what was sent as words and stays inside the screen', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string; title: string }[]>('/applications'))
    fake.answer(`GET /applications/${first!.id}/sent`, () => COPY)
    await page.goto('/me?tab=activity&chip=applications')
    await page.getByRole('link', { name: first!.title }).click()
    await expect(page.getByRole('heading', { level: 1, name: first!.title })).toBeVisible()
    await expect(page.getByText('<b>보낸 내용</b>')).toBeVisible()
    await expect(page.getByRole('button', { name: /포트폴리오.*받기/ })).toBeVisible()
    await expect(page.getByText('12월 1일에 보낸 서류예요.')).toBeVisible()
    expect(await page.evaluate(overflow)).toBe(0)
  })

  test('an empty profile gets no card', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    fake.answer(`GET /applications/${first!.id}/sent`, () => ({ ...COPY, profile: { headline: '', jobCategory: null, tenureYears: null, careers: [], skills: [], capturedAt: null } }))
    await page.goto(`/applications/${first!.id}`)
    await expect(page.getByText('<b>보낸 내용</b>')).toBeVisible()
    await expect(page.getByRole('heading', { name: '프로필' })).toHaveCount(0)
  })

  for (const [stage, headline, rows] of [['WITHDRAWN', '지원 취소', 0], ['REJECTED', '불합격', 0], ['OFFER', '합격', 1]] as const) {
    test(`the row of steps for ${stage}`, async ({ page, fake }) => {
      const [first] = (await fake.read<{ id: string }[]>('/applications'))
      fake.answer(`GET /applications/${first!.id}`, () => ({ ...first!, stage }))
      await page.goto(`/applications/${first!.id}`)
      await expect(page.getByRole('heading', { name: headline, exact: true })).toBeVisible()
      await expect(page.locator('.application-steps')).toHaveCount(rows)
    })
  }

  test('says a missing copy is missing, and an unknown answer the same way', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    fake.answer(`GET /applications/${first!.id}/sent`, () => ({ ...COPY, copy: 'LATER' }))
    await page.goto(`/applications/${first!.id}`)
    await expect(page.getByText('보관된 사본이 없어요.')).toBeVisible()
    await expect(page.getByText('보낸 이력서')).toHaveCount(0)
  })

  test('an application that went to no company speaks of no company', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    fake.answer(`GET /applications/${first!.id}`, () => ({ ...first!, stage: 'APPLIED', sentToCompany: false }))
    fake.answer(`GET /applications/${first!.id}/sent`, () => ({ ...COPY, copy: 'NONE', documents: [], files: [] }))
    await page.goto(`/applications/${first!.id}`)
    await expect(page.getByRole('heading', { name: '지원함' })).toBeVisible()
    await expect(page.getByText('회사', { exact: false }).filter({ hasText: /회사에 보낸|회사가 지금/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '지원 취소하기' })).toHaveCount(0)
  })

  test('withdraws once, after asking, and shows it at once', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string; revision: number; stage: string }[]>('/applications'))
    const application = { ...first!, stage: 'INTERVIEW' }
    fake.answer(`GET /applications/${first!.id}`, () => application)
    fake.answer(`PATCH /applications/${first!.id}`, () => application)
    await page.goto(`/applications/${first!.id}`)
    const open = page.getByRole('button', { name: '지원 취소하기' })
    await open.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: '그대로 두기' }).click()
    await expect(open).toBeFocused()
    await open.click()
    fake.fail(`PATCH /applications/${first!.id}`, 'offline')
    await page.getByRole('dialog').getByRole('button', { name: '지원 취소하기' }).click()
    await expect(page.getByText('지원을 취소하지 못했어요. 잠시 후 다시 시도해 주세요.').first()).toBeVisible()
    await open.click()
    const release = fake.hold(`PATCH /applications/${first!.id}`)
    const before = fake.of(`PATCH /applications/${first!.id}`).length
    await page.getByRole('dialog').getByRole('button', { name: '지원 취소하기' }).dblclick()
    application.stage = 'WITHDRAWN'
    release()
    await expect(page.getByText('지원을 취소했어요.').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: '지원 취소', exact: true })).toBeVisible()
    await expect(open).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    expect(fake.of(`PATCH /applications/${first!.id}`)).toHaveLength(before + 1)
    expect(fake.of(`PATCH /applications/${first!.id}`).at(-1)!.body).toMatchObject({ stage: 'WITHDRAWN', expectedRevision: first!.revision })
  })

  test('a withdrawal whose answer was lost is read and said as done', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    const application = { ...first!, stage: 'APPLIED' }
    fake.answer(`GET /applications/${first!.id}`, () => application)
    await page.goto(`/applications/${first!.id}`)
    await page.getByRole('button', { name: '지원 취소하기' }).click()
    await page.route(`**/api/v1/applications/${first!.id}`, (route) => {
      if (route.request().method() !== 'PATCH') return route.fallback()
      application.stage = 'WITHDRAWN'
      return route.abort()
    })
    await page.getByRole('dialog').getByRole('button', { name: '지원 취소하기' }).click()
    await expect(page.getByText('지원을 취소했어요.').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: '지원 취소', exact: true })).toBeVisible()
  })

  test('with no answer and no reading it says so, and the second press ends as done', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    const application = { ...first!, stage: 'APPLIED' }
    let cut = false
    fake.answer(`GET /applications/${first!.id}`, () => application)
    await page.goto(`/applications/${first!.id}`)
    await page.route(`**/api/v1/applications/${first!.id}`, (route) => {
      if (route.request().method() === 'PATCH' && application.stage !== 'WITHDRAWN') {
        application.stage = 'WITHDRAWN'
        cut = true
        return route.abort()
      }
      if (route.request().method() === 'PATCH') return route.fulfill({ status: 409, json: { error: { code: 'REVISION_CONFLICT', message: 'x' } } })
      return cut ? route.abort() : route.fallback()
    })
    const press = async () => {
      await page.getByRole('button', { name: '지원 취소하기' }).click()
      await page.getByRole('dialog').getByRole('button', { name: '지원 취소하기' }).click()
    }
    await press()
    await expect(page.getByText('연결이 끊겨서 취소됐는지 확인하지 못했어요. 다시 눌러 주세요.').first()).toBeVisible()
    cut = false
    await press()
    await expect(page.getByText('지원을 취소했어요.').first()).toBeVisible()
  })

  test('a stage that moved meanwhile is read again and said', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    const application = { ...first!, stage: 'APPLIED' }
    fake.answer(`GET /applications/${first!.id}`, () => application)
    await page.goto(`/applications/${first!.id}`)
    await page.getByRole('button', { name: '지원 취소하기' }).click()
    application.stage = 'REJECTED'
    await page.route(`**/api/v1/applications/${first!.id}`, (route) =>
      route.request().method() === 'PATCH' ? route.fulfill({ status: 409, json: { error: { code: 'REVISION_CONFLICT', message: 'x' } } }) : route.fallback(),
    )
    await page.getByRole('dialog').getByRole('button', { name: '지원 취소하기' }).click()
    await expect(page.getByText('그사이 전형 단계가 바뀌었어요. 확인하고 다시 시도해 주세요.').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: '불합격', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '지원 취소하기' })).toHaveCount(0)
  })

  test('a copy that is gone with its application is the not-found page', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string }[]>('/applications'))
    let reads = 0
    await page.route(`**/api/v1/applications/${first!.id}`, (route) =>
      (reads += 1) === 1 ? route.fallback() : route.fulfill({ status: 404, json: { error: { code: 'NOT_FOUND', message: 'x' } } }),
    )
    fake.answer(`GET /applications/${first!.id}`, () => first)
    fake.fail(`GET /applications/${first!.id}/sent`, 404)
    await page.goto(`/applications/${first!.id}`)
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
  })

  test('an API without the copy keeps the page and offers to try again', async ({ page, fake }) => {
    const [first] = (await fake.read<{ id: string; title: string }[]>('/applications'))
    fake.fail(`GET /applications/${first!.id}/sent`, 404)
    await page.goto(`/applications/${first!.id}`)
    await expect(page.getByText('보낸 서류를 불러오지 못했어요.')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: first!.title })).toBeVisible()
  })

  test('an application that is not there is the not-found page', async ({ page }) => {
    await page.goto('/applications/nope')
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
  })
})
