import { expect, test } from '@web/testing/e2e/fake'
import type { PostingDetail } from '@web/testing/e2e/api'

const ID = '7b1c0e4a-5d2f-4a8b-9c3e-1f2a3b4c5d6e'

test('the apply button can be reached before consent and says why it waits', async ({ page, fake }) => {
  const listed = await fake.read<PostingDetail>('/postings/p2')
  fake.answer(`GET /postings/${ID}`, () => ({ ...listed, id: ID }))
  fake.answer('GET /me/contact', () => ({ phone: '010-0000-0000', email: 'me@push.app', loginEmail: 'me@push.app' }))
  await fake.signIn('personal')
  await page.goto(`/postings/${ID}`)
  await page.getByRole('button', { name: '지원하기' }).filter({ visible: true }).first().click()
  const confirm = page.getByRole('dialog').getByRole('button', { name: /지원하기$/ })
  await expect(confirm).toHaveAccessibleDescription('필수 동의를 체크하면 지원할 수 있어요.')
  await confirm.focus()
  await expect(confirm).toBeFocused()
  await confirm.press('Enter')
  expect(fake.sent.filter((item) => item.method === 'POST' && item.path.endsWith('/apply'))).toHaveLength(0)
})

test('the date of an applicant is read with its name on a wide screen', async ({ page, fake }) => {
  await fake.signIn('employer')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/employer/postings/job-1/applicants')
  await expect(page.getByRole('listitem').first()).toContainText('지원일')
  await expect(page.locator('.applicant-row .biz-date').first()).toMatchAriaSnapshot('- text: /지원일 ?10월/')
})
