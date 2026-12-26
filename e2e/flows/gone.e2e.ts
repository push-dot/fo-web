import type { Contact, PostingDetail } from '@web/testing/e2e/api'
import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

const MISSING = '00000000-0000-4000-8000-000000000000'

test.describe('a posting or an offer that answers 404', () => {
  test.use(NARROW)

  test('says the posting is closed or gone and leads to the postings', async ({ page, fake }) => {
    await fake.signIn('personal')
    fake.fail(`GET /postings/${MISSING}`, 404)
    await page.goto(`/postings/${MISSING}`)
    await expect(page.getByRole('heading', { name: '마감됐거나 없는 공고예요' })).toBeVisible()
    await page.getByRole('button', { name: '공고 목록으로 가기' }).click()
    await expect(page).toHaveURL(/\/jobs$/)
  })

  test('says in the sheet that the posting closed while applying', async ({ page, fake }) => {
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
    fake.fail(`POST /postings/${id}/apply`, 404)
    fake.fail(`GET /postings/${id}`, 404)
    await sheet.getByRole('button', { name: /지원하기$/ }).click()
    await expect(sheet.getByText('공고가 마감돼서 지원할 수 없어요.')).toBeVisible()
  })

  test('says the offer cannot be seen and leads back to the list', async ({ page, fake }) => {
    await fake.signIn('personal')
    fake.fail('GET /me/offers/offer-1', 404)
    await page.goto('/offers/offer-1')
    await expect(page.getByRole('heading', { name: '지금은 볼 수 없는 제안이에요.' })).toBeVisible()
    await page.getByRole('button', { name: '제안 목록으로 가기' }).click()
    await expect(page).toHaveURL(/\/offers$/)
  })
})
