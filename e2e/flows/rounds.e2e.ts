import type { Request } from '@playwright/test'
import { expect, test } from '@web/testing/e2e/fake'

const DELAY_MS = 500

const PAGES = [
  ['personal', '/jobs', 2] as const,
  ...['/hub', '/social', '/me', '/me?tab=documents', '/offers', '/notifications', '/settings', '/settings/blocked'].map((path) => ['personal', path, 1] as const),
  ...['/employer/postings', '/employer/postings/new', '/employer/members', '/employer/plans', '/settings', '/me'].map((path) => ['employer', path, 1] as const),
  ...['/employer/chat', '/employer/chat/new'].map((path) => ['employer', path, 2] as const),
]

type Asked = { method: string; url: string; start: number; end: number }

const roundsOf = (asked: Asked[]) => {
  const rounds: Asked[][] = []
  let firstEnd = 0
  for (const request of asked) {
    if (!rounds.length || request.start >= firstEnd) {
      rounds.push([request])
      firstEnd = request.end
    } else {
      rounds.at(-1)!.push(request)
      firstEnd = Math.min(firstEnd, request.end)
    }
  }
  return rounds
}

for (const [who, path, limit] of PAGES) {
  test(`${who} ${path} asks in at most ${limit} rounds`, async ({ page, fake }) => {
    await fake.signIn(who)
    if (path.startsWith('/employer/chat')) {
      const consents = await fake.read<Record<string, unknown>>('/me/consents')
      fake.answer('GET /me/consents', () => ({ ...consents, aiTransfer: { at: '2026-12-01T00:00:00Z' } }))
    }
    await page.context().route('**/api/v1/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
      await route.fallback()
    })
    const asked = new Map<Request, Asked>()
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/') && request.method() !== 'OPTIONS') asked.set(request, { method: request.method(), url: request.url(), start: Date.now(), end: Infinity })
    })
    const done = (request: Request) => {
      const found = asked.get(request)
      if (found) found.end = Date.now()
    }
    page.on('requestfinished', done)
    page.on('requestfailed', done)
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    if (path.startsWith('/employer/chat')) await expect(page.getByRole('textbox', { name: '메시지' })).toBeVisible()
    const all = [...asked.values()]
    const rounds = roundsOf(all)
    const list = rounds.map((round, at) => `${at + 1}: ${round.map((item) => `${item.method} ${item.url.split('/api/v1')[1]}`).join(', ')}`).join('\n')
    expect(all.length).toBeGreaterThan(0)
    expect(rounds.length, list).toBeLessThanOrEqual(limit)
    const gets = all.filter((item) => item.method === 'GET').map((item) => item.url)
    expect(gets, list).toEqual([...new Set(gets)])
  })
}
