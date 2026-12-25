import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createHandler } from './handler'

const handler = createHandler(readFileSync('public/_headers', 'utf8'))
const env = { ASSETS: { fetch: async () => new Response('<div id="root"></div>') } }

describe('the posting list address', () => {
  it.each(['https://push.devcyjoon.tech', 'https://push-fo-web.youngjoon568.workers.dev'])('moves to the jobs page on %s', async (origin) => {
    for (const method of ['GET', 'HEAD']) {
      for (const path of ['/postings', '/postings/']) {
        const response = await handler.fetch(new Request(`${origin}${path}?q=a&from=app`, { method }), env)
        expect(response.status).toBe(301)
        expect(response.headers.get('Location')).toBe(`${origin}/jobs?q=a&from=app`)
      }
    }
  })

  it('leaves one posting where it is', async () => {
    const response = await handler.fetch(new Request('https://push.devcyjoon.tech/postings/abc'), env)
    expect(response.headers.get('Location')).toBeNull()
  })
})
