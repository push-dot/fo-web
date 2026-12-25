import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import renderFirstView from '../../dist-ssr/render-first-view.js'
import { expect, test, type FakeServer } from '@web/testing/e2e/fake'

const POSTING = '11111111-2222-4333-8444-555555555555'

const serve = async (page: Page, { path = '/', posting, entry = 'held' }: { path?: string; posting?: { id: string }; entry?: 'held' | 'lost' } = {}) => {
  const shell = readFileSync('dist/index.html', 'utf8')
  const html = shell.replace('<div id="root">', (root) => `${renderFirstView(path, posting)}${root}`)
  await page.route('**/*.woff2', (route) => route.abort())
  await page.route((url) => url.pathname === path, (route) => (route.request().resourceType() === 'document' ? route.fulfill({ contentType: 'text/html', body: html }) : route.fallback()))
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/assets/index-*.js', async (route) => {
    if (entry === 'lost') return route.abort()
    await held
    await route.fallback()
  })
  await page.goto(path, { waitUntil: 'commit' })
  return release
}

const shownPosting = async (fake: FakeServer) => {
  const [first] = await fake.read<{ id: string }[]>('/postings')
  const full = await fake.read<Record<string, unknown>>(`/postings/${first!.id}`)
  const posting = { ...full, id: POSTING }
  fake.answer(`GET /postings/${POSTING}`, () => posting)
  return posting
}

test('the app takes over the first view without moving what is read', async ({ page }) => {
  const release = await serve(page)
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 700))
  const before = await heading.boundingBox()
  release()
  await expect(page.locator('#first')).toHaveCount(0)
  await expect(page.locator('#root h1')).toBeVisible()
  expect(await heading.boundingBox()).toEqual(before)
  expect(await page.evaluate(() => window.scrollY)).toBe(700)
})

test('the first view has the chosen theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('push-theme', 'dark'))
  await serve(page)
  await expect(page.locator('#first h1')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('body')).not.toHaveCSS('background-color', 'rgb(255, 255, 255)')
})

test('a signed-in person never sees the signed-out first view', async ({ page, fake }) => {
  await fake.signIn('personal')
  await serve(page)
  await expect(page.locator('#first-view')).toBeAttached()
  await expect(page.locator('#first')).toHaveCount(0)
})

test('the app does not show the first view inside itself', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { ReactNativeWebView: { postMessage: () => undefined } }))
  await serve(page)
  await expect(page.locator('#first-view')).toBeAttached()
  await expect(page.locator('#first')).toHaveCount(0)
})

test('what was typed in the search field and the focus stay', async ({ page }) => {
  const release = await serve(page)
  const field = page.locator('#first [role=search] input')
  await field.pressSequentially('백엔드')
  release()
  await expect(page.locator('#first')).toHaveCount(0)
  const kept = page.locator('#root [role=search] input')
  await expect(kept).toHaveValue('백엔드')
  await expect(kept).toBeFocused()
  await page.keyboard.type(' 개발')
  await expect(kept).toHaveValue('백엔드 개발')
})

test('the search form leads to the result before the app is there', async ({ page }) => {
  await serve(page)
  await page.locator('#first [role=search] input').fill('백엔드')
  await page.locator('#first [role=search] input').press('Enter')
  await page.waitForURL(/\/search\?q=/, { waitUntil: 'commit' })
  expect(new URL(page.url()).searchParams.get('q')).toBe('백엔드')
})

test('the retry box is in sight when the entry script is lost', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('push-reload', JSON.stringify({ since: Date.now(), count: 3 })))
  await serve(page, { entry: 'lost' })
  await expect(page.locator('#first h1')).toBeVisible()
  await expect(page.getByText('페이지를 불러오지 못했어요')).toBeInViewport()
  await expect(page.getByRole('button', { name: '다시 시도' })).toBeInViewport()
})

test('a signed-out reader does not ask for the posting again, which the server never counts', async ({ page, fake }) => {
  const posting = await shownPosting(fake)
  const asked: string[] = []
  page.on('request', (request) => request.method() === 'GET' && request.url().endsWith(`/postings/${POSTING}`) && asked.push(request.url()))
  const release = await serve(page, { path: `/postings/${POSTING}`, posting })
  asked.length = 0
  release()
  await expect(page.locator('#first')).toHaveCount(0)
  await expect(page.locator('#root h1')).toBeVisible()
  expect(asked).toEqual([])
})

test('a signed-in reader asks for the posting with a token, so the view counts', async ({ page, fake }) => {
  const posting = await shownPosting(fake)
  await fake.signIn('personal')
  const asked = page.waitForRequest((request) => request.method() === 'GET' && request.url().includes(`/api/v1/postings/${POSTING}`))
  const release = await serve(page, { path: `/postings/${POSTING}`, posting })
  release()
  expect((await asked).headers()['authorization']).toMatch(/^Bearer /)
})

const openGuestPosting = async (page: Page, fake: FakeServer) => {
  const posting = await shownPosting(fake)
  const release = await serve(page, { path: `/postings/${POSTING}`, posting })
  await expect(page.locator('#first h1')).toBeVisible()
  return release
}

const early = (page: Page, name: string) => page.locator('#first').getByRole('button', { name, exact: true }).filter({ visible: true }).first()

const takenOver = async (page: Page, release: () => void) => {
  release()
  await expect(page.locator('#first')).toHaveCount(0)
  await expect(page.locator('#root h1')).toBeVisible()
}

test('지원하기 pressed early opens what it opens today, once', async ({ page, fake }) => {
  const release = await openGuestPosting(page, fake)
  await early(page, '지원하기').click()
  await early(page, '지원하기').click()
  await takenOver(page, release)
  await expect(page.getByRole('dialog')).toHaveCount(1)
})

test('북마크 pressed early leads to the sign-in, as the last press', async ({ page, fake }) => {
  const release = await openGuestPosting(page, fake)
  await early(page, '지원하기').click()
  await early(page, '북마크').click()
  release()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => sessionStorage.getItem('push-return-to'))).toBe(`/postings/${POSTING}`)
})

test('a link pressed afterwards drops the press', async ({ page, fake }) => {
  const release = await openGuestPosting(page, fake)
  await early(page, '북마크').click()
  await page.evaluate(() => document.querySelector('#first main a')!.addEventListener('click', (event) => event.preventDefault()))
  await page.locator('#first main a').first().click()
  await takenOver(page, release)
  expect(new URL(page.url()).pathname).toBe(`/postings/${POSTING}`)
})

test('공유 says it is not ready until the app has taken over', async ({ page, fake }) => {
  const release = await openGuestPosting(page, fake)
  await expect(early(page, '공유')).toHaveAttribute('aria-disabled', 'true')
  await expect(early(page, '공유')).toHaveCSS('opacity', '0.45')
  await takenOver(page, release)
  await expect(page.locator('#root').getByRole('button', { name: '공유' }).filter({ visible: true }).first()).not.toHaveAttribute('aria-disabled', 'true')
})

test('a press after the take over is not done again', async ({ page, fake }) => {
  const release = await openGuestPosting(page, fake)
  await takenOver(page, release)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(new URL(page.url()).pathname).toBe(`/postings/${POSTING}`)
})

const openPersonalList = async (page: Page, fake: FakeServer, baseURL: string) => {
  const data = (await fake.read<Record<string, unknown>[]>('/postings?sort=latest&limit=12')).slice(0, 12)
  const list = { data, page: { nextCursor: null, hasMore: false, total: data.length } }
  const html = readFileSync('dist/index.html', 'utf8').replace('<div id="root">', (root) => `${renderFirstView('/', undefined, list)}${root}`)
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/assets/index-*.js', async (route) => {
    await held
    await route.fallback()
  })
  await page.route((url) => url.hostname.startsWith('personal.') && url.pathname === '/', (route) => (route.request().resourceType() === 'document' ? route.fulfill({ contentType: 'text/html', body: html }) : route.fallback()))
  await page.goto(`http://personal.${new URL(baseURL).host}/`, { waitUntil: 'commit' })
  await expect(page.locator('#first .jc').first()).toBeVisible()
  return release
}

test('the job list of personal is in the first view and the app takes it over without a second asking', async ({ page, fake, baseURL }) => {
  const asked: string[] = []
  const fonts: string[] = []
  page.on('request', (request) => request.url().includes('/api/v1/postings') && asked.push(request.url()))
  page.on('request', (request) => request.url().endsWith('.woff2') && fonts.push(request.url()))
  const release = await openPersonalList(page, fake, baseURL!)
  const card = page.locator('#first .jc').first()
  const before = await card.boundingBox()
  await page.waitForTimeout(500)
  expect(fonts).toEqual([])
  release()
  await expect(page.locator('#first')).toHaveCount(0)
  await expect(page.locator('#root .jc').first()).toBeVisible()
  expect(await page.locator('#root .jc').first().boundingBox()).toEqual(before)
  await expect.poll(() => fonts.length).toBeGreaterThan(0)
  expect(asked.filter((url) => !url.includes('locations'))).toEqual([])
})

test('a card is a link from the first HTML', async ({ page, fake, baseURL }) => {
  await openPersonalList(page, fake, baseURL!)
  await page.locator('#first .jc-copy').first().click()
  await page.waitForURL(/\/postings\//, { waitUntil: 'commit' })
})

test('a filter pressed early opens when the app is there', async ({ page, fake, baseURL }) => {
  const release = await openPersonalList(page, fake, baseURL!)
  await page.locator('#first [data-press="filter-category"]').click()
  release()
  await expect(page.locator('#first')).toHaveCount(0)
  await expect(page.locator('#root [data-press="filter-category"]')).toHaveAttribute('aria-expanded', 'true')
})

test('a card bookmark pressed early leads to the sign-in', async ({ page, fake, baseURL }) => {
  const release = await openPersonalList(page, fake, baseURL!)
  await page.locator('#first .bm').first().click()
  release()
  await expect(page).toHaveURL(/\/login/)
})
