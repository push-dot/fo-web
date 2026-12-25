import type { Page } from '@playwright/test'
import { expect, test } from '@web/testing/e2e/fake'
import { NARROW } from './steps'

const SURFACE = '00000000-0000-4000-8000-00000000b16c'
const NOTE = '37개 항목은 여기에 보이지 않아요.'
const MORE = '외 37개 생략'

const text = (id: string, words: string) => ({ id, component: 'Text', text: words })
const long = (label: string, index: number, length: number) => `${label} ${index + 1} ${'지어낸 긴 문장이에요. '.repeat(length)}`

const atLimit = () => {
  const rows = Array.from({ length: 193 }, (_, index) => text(`row${index}`, long('항목', index, 12)))
  const plan = {
    id: 'plan',
    component: 'PushPlan',
    title: '계획',
    rows: Array.from({ length: 200 }, (_, index) => ({ tag: '', tone: 'accent', label: long('단계', index, 2), note: '' })),
  }
  const diff = {
    id: 'diff',
    component: 'PushDiff',
    title: '바뀌는 줄',
    lines: Array.from({ length: 200 }, (_, index) => ({ sign: '+', text: long('줄', index, 74) })),
  }
  const choice = {
    id: 'choice',
    component: 'PushChoice',
    form: 'buttons',
    questions: [{ id: 'q', choices: [{ id: 'reject', label: '닫기' }, { id: 'approve', label: '실행' }] }],
    answer: 'pick',
    open: { '@path': '/open' },
    picked: { '@path': '/picked' },
    selected: { '@path': '/selected' },
  }
  const parts = [text('title', '지어낸 내용을 한꺼번에 바꿔요'), text('hidden', NOTE), ...rows, text('more', MORE), plan, diff, choice]
  const components = [{ id: 'root', component: 'Column', children: parts.map((part) => part.id) }, ...parts]
  const messages = [
    { version: '1.0', createSurface: { surfaceId: SURFACE, catalogId: 'https://push.app/a2ui/catalogs/push/v1/catalog.json' } },
    { version: '1.0', updateComponents: { surfaceId: SURFACE, components } },
    { version: '1.0', updateDataModel: { surfaceId: SURFACE, path: '/', value: { open: true, picked: [], selected: { q: [] } } } },
  ]
  return { components, frame: { type: 'a2ui', kind: 'approval', surfaceId: SURFACE, messages, seq: 1 } }
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.use(NARROW)

test('a Bot card at the server limit draws, says what it left out and can be answered', async ({ page, fake }, info) => {
  const card = atLimit()
  const bytes = Buffer.byteLength(JSON.stringify(card.frame.messages))
  expect(card.components).toHaveLength(200)
  expect(bytes).toBeGreaterThan(570_000)
  expect(bytes).toBeLessThanOrEqual(600_000)
  test.setTimeout(90_000)
  await fake.signIn('employer')
  const [conversation] = await fake.read<{ id: string }[]>('/conversations?audience=EMPLOYER')
  const messages = await fake.read<{ id: string; role: string }[]>(`/conversations/${conversation!.id}/messages`)
  const said = (role: string) => [...messages].reverse().find((message) => message.role === role)?.id ?? null
  fake.paged(`GET /conversations/${conversation!.id}/turns`, [[{ jobId: 'big', status: 'DONE', createdAt: '2026-12-01T00:00:00Z', userMessageId: said('USER'), assistantMessageId: said('ASSISTANT'), answer: null, events: [card.frame] }]])
  await page.goto(`/employer/chat/${conversation!.id}`)
  const agree = page.getByRole('button', { name: '확인하고 시작하기' })
  await expect(agree).toBeVisible()
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const answered = page.waitForResponse((response) => response.url().endsWith(`/conversations/${conversation!.id}/turns`))
  await agree.click()
  await answered
  const start = Date.now()
  const surface = page.locator(`[data-surface="${SURFACE}"]`)
  await expect(surface.getByText(NOTE)).toBeVisible({ timeout: 60_000 })
  await expect(surface.getByRole('button', { name: '실행' })).toBeVisible({ timeout: 60_000 })
  info.annotations.push({ type: 'draw', description: `${Date.now() - start} ms at 4x, ${bytes} bytes` })
  console.log(`draw ${Date.now() - start} ms at 4x, ${bytes} bytes`)
  await surface.getByText(NOTE).scrollIntoViewIfNeeded()
  await expect(surface.getByText(NOTE)).toBeInViewport({ ratio: 1 })
  await expect(surface.getByText(MORE)).toBeAttached()
  expect(await overflow(page)).toBe(0)
  await page.getByRole('textbox', { name: '메시지' }).fill('계속 써져요')
  await surface.getByRole('button', { name: '실행' }).click({ timeout: 15_000 })
  await expect.poll(() => fake.of(`POST /conversations/${conversation!.id}/approvals/${SURFACE}`).length, { timeout: 15_000 }).toBe(1)
})
