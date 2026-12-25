import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

type Item = Record<string, unknown>

const at = '2026-12-01T00:00:00.000Z'
const person = (id: string, displayName: string) => ({ id, displayName, avatarUrl: null })
const post = (id: string, title: string) => ({ id, title, author: person('u1', '김서준'), category: 'work', body: '본문', imageUrls: [], commentCount: 0, viewCount: 0, createdAt: at })
const notice = (id: string, title: string) => ({ id, type: 'COMMENT', title, body: '', readAt: null, createdAt: at, target: null })

test.describe('a list longer than one page', () => {
  test.use(NARROW)

  test.beforeEach(async ({ fake }) => {
    await fake.signIn('personal')
  })

  test('follows are all there, and the last one can be removed from the second page', async ({ page, fake }) => {
    const [base] = await fake.read<Item[]>('/profiles')
    const first = { ...base, userId: 'f1', displayName: '첫째 사람' }
    const second = { ...base, userId: 'f2', displayName: '둘째 사람' }
    fake.paged('GET /me/follows', [[first], [second]])
    await page.goto('/me?tab=activity&chip=follows')
    await expect(page.getByText('둘째 사람')).toBeVisible()
    await expect(page.getByText('팔로우한 사람 2명')).toBeVisible()
    fake.paged('GET /me/follows', [[first]])
    await page.getByRole('listitem').filter({ hasText: '둘째 사람' }).getByRole('button').click()
    await expect(page.getByText('둘째 사람')).toHaveCount(0)
    await expect(page.getByText('팔로우한 사람 1명')).toBeVisible()
  })

  test('posts of mine and posts I answered load as the list is read', async ({ page, fake }) => {
    fake.paged('GET /me/posts', [[post('p1', '첫째 글')], [post('p2', '둘째 글')]])
    fake.paged('GET /me/commented-posts', [[post('c1', '첫째 댓글 단 글')], [post('c2', '둘째 댓글 단 글')]])
    await page.goto('/me?tab=activity&chip=posts')
    await expect(page.getByRole('link', { name: /둘째 글/ })).toBeVisible()
    await expect(page.locator('.posts-head .num')).toHaveText('2')
    fake.paged('GET /me/posts', [[post('p1', '첫째 글')]])
    await page.getByRole('button', { name: '둘째 글 글 메뉴' }).click()
    await page.getByRole('menuitem', { name: '삭제하기' }).click()
    await page.getByRole('dialog').getByRole('button', { name: '삭제하기' }).click()
    await expect(page.getByRole('link', { name: /둘째 글/ })).toHaveCount(0)
    await expect(page.locator('.posts-head .num')).toHaveText('1')
    await page.getByRole('button', { name: '보기', exact: true }).click()
    await page.getByRole('menuitemradio', { name: /댓글/ }).click()
    await expect(page.getByRole('link', { name: /둘째 댓글 단 글/ })).toBeVisible()
  })

  test('bookmarks are all there', async ({ page, fake }) => {
    const [base] = await fake.read<Item[]>('/me/bookmarks')
    fake.paged('GET /me/bookmarks', [[{ ...base, id: 'b1', title: '첫째 공고' }], [{ ...base, id: 'b2', title: '둘째 공고' }]])
    await page.goto('/me?tab=activity&chip=bookmarks')
    await expect(page.getByRole('button', { name: '둘째 공고 북마크' })).toBeVisible()
    await expect(page.locator('.my-count')).toContainText('2')
  })

  test('applications are all counted', async ({ page, fake }) => {
    const [base] = await fake.read<Item[]>('/applications')
    fake.paged('GET /applications', [[{ ...base, id: 'a1', title: '첫째 지원' }], [{ ...base, id: 'a2', title: '둘째 지원' }]])
    await page.goto('/me?tab=activity&chip=applications')
    await expect(page.getByText('둘째 지원')).toBeVisible()
    await expect(page.getByRole('button', { name: '전체 2' })).toBeVisible()
  })

  test('offers are all counted', async ({ page, fake }) => {
    const [base] = await fake.read<Item[]>('/me/offers')
    const from = (id: string, name: string) => ({ ...base, id, sender: { ...(base!.sender as Item), displayName: name, companyName: name } })
    fake.paged('GET /me/offers', [[from('o1', '첫째 회사')], [from('o2', '둘째 회사')]])
    await page.goto('/offers')
    await expect(page.getByText('둘째 회사').first()).toBeVisible()
    await expect(page.getByRole('tab', { name: '받은 제안 2' })).toBeVisible()
  })

  test('blocked people are all there, and can be unblocked from the second page', async ({ page, fake }) => {
    const blocked = (id: string, name: string) => ({ user: person(id, name), createdAt: at })
    fake.paged('GET /me/blocks', [[blocked('x1', '첫째 차단')], [blocked('x2', '둘째 차단')]])
    await page.goto('/settings/blocked')
    await expect(page.getByText('둘째 차단')).toBeVisible()
    fake.paged('GET /me/blocks', [[blocked('x1', '첫째 차단')]])
    await page.getByRole('listitem').filter({ hasText: '둘째 차단' }).getByRole('button').click()
    await expect(page.getByText('둘째 차단')).toHaveCount(0)
    await expect(page.getByText('첫째 차단')).toBeVisible()
  })

  test('notifications load as the list is read, on the page and under the bell', async ({ page, fake }) => {
    fake.paged('GET /me/notifications', [[notice('n1', '첫째 알림')], [notice('n2', '둘째 알림')]])
    await page.goto('/notifications')
    await expect(page.getByText('둘째 알림')).toBeVisible()
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/')
    await page.getByRole('button', { name: /^알림 \d개$/ }).click()
    await expect(page.getByRole('dialog').getByText('둘째 알림')).toBeVisible()
  })
})

test('a filter the address names and nobody knows is left out', async ({ page }) => {
  await page.goto('/jobs?category=NOPE&careerYears=99&employmentType=x')
  await expect(page.locator('.job-grid > *').first()).toBeVisible()
})
