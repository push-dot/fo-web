import { randomUUID } from 'node:crypto'
import { expect, request, test, type APIRequestContext, type Page } from '@playwright/test'

const need = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`set ${name}`)
  return value
}

const API = process.env.PUSH_STAGING_API ?? 'https://push-be-staging.youngjoon568.workers.dev/api/v1'
const PERSONAL = process.env.PUSH_WEB_PERSONAL ?? 'https://personal.staging.push.devcyjoon.tech'
const COMPANY = process.env.PUSH_WEB_COMPANY ?? 'https://company.staging.push.devcyjoon.tech'
const MARK = '[main-path]'
const TITLE = `${MARK} ${randomUUID().slice(0, 8)}`

type Account = { email: string; password: string }
type Row = { id: string; title: string; fileName?: string; revision: number; status?: string; stage?: string }

const person = (): Account => ({ email: need('PUSH_STAGING_PERSON_EMAIL'), password: need('PUSH_STAGING_PERSON_PASSWORD') })
const company = (): Account => ({ email: need('PUSH_STAGING_COMPANY_EMAIL'), password: need('PUSH_STAGING_COMPANY_PASSWORD') })

const tokens = new Map<string, string>()

const signedApi = async (account: Account) => {
  let token = tokens.get(account.email)
  if (!token) {
    const open = await request.newContext()
    const answer = await open.post(`${API}/auth/email/login`, { data: account })
    expect(answer.status(), 'api sign in').toBe(200)
    token = ((await answer.json()) as { data: { accessToken: string } }).data.accessToken
    tokens.set(account.email, token)
    await open.dispose()
  }
  return request.newContext({ extraHTTPHeaders: { authorization: `Bearer ${token}` } })
}

const rows = async (api: APIRequestContext, path: string) => {
  const answer = await api.get(`${API}/${path}?limit=50`)
  expect(answer.status(), 'list for clean-up').toBe(200)
  return ((await answer.json()) as { data: Row[] }).data.filter((row) => (row.fileName ?? row.title).startsWith(MARK))
}

const ENDED = ['WITHDRAWN', 'REJECTED', 'ACCEPTED']
const openApplications = async (api: APIRequestContext) => (await rows(api, 'applications')).filter((row) => !ENDED.includes(row.stage ?? ''))
const openPostings = async (api: APIRequestContext) => (await rows(api, 'companies/me/postings')).filter((row) => row.status !== 'CLOSED')

const addFile = async () => {
  const api = await signedApi(person())
  const answer = await api.post(`${API}/sources?kind=resume`, {
    headers: { 'idempotency-key': randomUUID() },
    multipart: { kind: 'resume', file: { name: `${TITLE}.txt`, mimeType: 'text/plain', buffer: Buffer.from('자동 점검용으로 지어낸 이력서예요. 실제 사람의 정보가 아니에요.\n') } },
  })
  expect(answer.status(), 'add a file').toBe(201)
  await api.dispose()
}

const cleanUp = async () => {
  const [mine, theirs] = [await signedApi(person()), await signedApi(company())]
  for (const row of await openApplications(mine)) await mine.patch(`${API}/applications/${row.id}`, { data: { expectedRevision: row.revision, stage: 'WITHDRAWN' } })
  for (const row of await openPostings(theirs)) await theirs.post(`${API}/postings/${row.id}/close`, { headers: { 'idempotency-key': randomUUID() }, data: { expectedRevision: row.revision } })
  for (const row of await rows(mine, 'sources')) await mine.delete(`${API}/sources/${row.id}`)
  const left = { files: (await rows(mine, 'sources')).length, applications: (await openApplications(mine)).length, postings: (await openPostings(theirs)).length }
  await Promise.all([mine.dispose(), theirs.dispose()])
  return left
}

const answered = (page: Page, method: string, path: RegExp) =>
  page.waitForResponse((response) => response.request().method() === method && path.test(new URL(response.url()).pathname), { timeout: 60_000 })

const signInCompany = async (page: Page) => {
  const { email, password } = company()
  await page.goto(`${COMPANY}/login?accountType=EMPLOYER`)
  await page.locator('input[type=email]').fill(email)
  await page.locator('input[type=password]').fill(password)
  const signedIn = answered(page, 'POST', /\/auth\/email\/login$/)
  await page.locator('form button[type=submit]').click()
  const response = await signedIn
  expect(response.status()).toBe(200)
  tokens.set(email, ((await response.json()) as { data: { accessToken: string } }).data.accessToken)
  await page.waitForURL((url) => !url.pathname.startsWith('/login'))
}

const signInPerson = async (page: Page) => {
  await page.goto(`${PERSONAL}/jobs`)
  const { status, token } = await page.evaluate(
    async ({ url, body }) => {
      const send = (headers: Record<string, string>) => fetch(url, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', ...headers }, body })
      const answer = await send({ 'x-csrf': '1' }).catch(() => send({}))
      if (!answer.ok) return { status: answer.status, token: '' }
      const { data } = (await answer.json()) as { data: { accessToken: string } }
      localStorage.setItem('push-web-session', JSON.stringify(data))
      sessionStorage.setItem('push-web-session', JSON.stringify(data))
      return { status: answer.status, token: data.accessToken }
    },
    { url: `${API}/auth/email/login`, body: JSON.stringify(person()) },
  )
  expect(status).toBe(200)
  tokens.set(person().email, token)
}

test('a company and a person go through posting, applying, answering and closing', async ({ browser }) => {
  const viewport = { width: 1280, height: 900 }
  const companyPage = await (await browser.newContext({ viewport, locale: 'ko-KR' })).newPage()
  const personPage = await (await browser.newContext({ viewport, locale: 'ko-KR' })).newPage()
  let postingId = ''
  let applicationId = ''
  try {
    await test.step('company signs in', () => signInCompany(companyPage))

    await test.step('company posts', async () => {
      await companyPage.goto(`${COMPANY}/employer/postings/new`)
      await companyPage.getByLabel('공고 제목', { exact: true }).fill(TITLE)
      await companyPage.getByLabel('근무지', { exact: true }).fill('서울')
      await companyPage.getByLabel('하는 일', { exact: true }).fill('자동 점검용 공고예요. 지원하지 마세요.')
      await companyPage.getByLabel('자격 요건', { exact: true }).fill('없어요')
      const made = answered(companyPage, 'POST', /\/postings$/)
      await companyPage.getByRole('button', { name: '공고 올리기' }).first().click()
      const response = await made
      expect(response.status()).toBe(201)
      postingId = ((await response.json()) as { data: Row }).data.id
    })

    await test.step('person signs in', () => signInPerson(personPage))

    await test.step('person adds a file', addFile)

    await test.step('person opens the posting and applies', async () => {
      await personPage.goto(`${PERSONAL}/postings/${postingId}`)
      await expect(personPage.getByRole('heading', { name: TITLE })).toBeVisible()
      await personPage.getByRole('button', { name: '지원하기' }).first().click()
      const sheet = personPage.getByRole('dialog')
      const confirm = sheet.getByRole('button', { name: /지원하기$/ })
      await expect(confirm).toBeVisible()
      await sheet.getByRole('checkbox', { name: /필수/ }).check({ force: true })
      const sent = answered(personPage, 'POST', /\/apply$/)
      await confirm.click()
      const response = await sent
      expect(response.status()).toBe(201)
      applicationId = ((await response.json()) as { data: Row }).data.id
    })

    await test.step('person sees the application', async () => {
      await personPage.goto(`${PERSONAL}/me?tab=activity&chip=applications`)
      await personPage.getByRole('link', { name: TITLE }).click()
      await expect(personPage.getByRole('heading', { name: '지원함', exact: true })).toBeVisible()
    })

    const applicant = () => `${COMPANY}/employer/postings/${postingId}/applicants/${applicationId}`
    const answer = '서류 통과'

    await test.step('company reads the application and answers it', async () => {
      await companyPage.goto(applicant())
      const choice = companyPage.getByRole('radio', { name: answer, exact: true })
      const moved = answered(companyPage, 'PATCH', /\/applicants\/[^/]+$/)
      await choice.click()
      expect((await moved).status()).toBe(200)
      await expect(choice).toBeChecked()
    })

    await test.step('person reads the answer and withdraws', async () => {
      await personPage.goto(`${PERSONAL}/applications/${applicationId}`)
      await expect(personPage.getByRole('heading', { name: '서류 통과', exact: true })).toBeVisible()
      await personPage.getByRole('button', { name: '지원 취소하기' }).click()
      await personPage.getByRole('dialog').or(personPage.getByRole('alertdialog')).getByRole('button', { name: '지원 취소하기' }).click()
      await expect(personPage.getByRole('heading', { name: '지원 취소', exact: true })).toBeVisible()
    })

    await test.step('company sees the withdrawal and closes the posting', async () => {
      await companyPage.goto(applicant())
      await expect(companyPage.getByText('지원 취소').first()).toBeVisible()
      await companyPage.goto(`${COMPANY}/employer/postings/${postingId}/edit`)
      await companyPage.getByRole('button', { name: '마감하기' }).click()
      const closed = answered(companyPage, 'POST', /\/close$/)
      await companyPage.getByRole('dialog').or(companyPage.getByRole('alertdialog')).getByRole('button', { name: '마감하기' }).click()
      expect((await closed).status()).toBe(200)
    })
  } finally {
    await test.step('clean up', async () => {
      expect.soft(await cleanUp(), 'left open on staging').toEqual({ files: 0, applications: 0, postings: 0 })
    })
  }
})
