import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { stagingAnswer } from './staging-answer'
import { staged } from '../../scripts/point-at-staging.mjs'

const env = { ASSETS: { fetch: async () => new Response('file') } }
const ask = (path: string, answer: () => Response = () => new Response('page')) => stagingAnswer(async () => answer())(new Request(`https://company.staging.push.devcyjoon.tech${path}`), env)

describe('a staging Worker', () => {
  it('marks every answer, a read-only one too', async () => {
    for (const answer of [() => new Response('page'), () => Response.redirect('https://push.devcyjoon.tech/terms', 302)]) {
      const marked = await ask('/terms', answer)
      expect(marked.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
      expect(marked.status).toBe(answer().status)
      expect(marked.headers.get('Location')).toBe(answer().headers.get('Location'))
    }
  })

  it('refuses every robot and lists nothing', async () => {
    expect(await (await ask('/robots.txt')).text()).toBe('User-agent: *\nDisallow: /\n')
    expect(await (await ask('/sitemap.xml')).text()).not.toContain('<loc>')
  })

  it('is built against the staging API alone, with its files unindexed', () => {
    for (const [file, change] of Object.entries(staged)) {
      const text = change(readFileSync(file, 'utf8'))
      expect(text, file).toContain('https://push-be-staging.youngjoon568.workers.dev')
      expect(text, file).not.toContain('https://push-be.youngjoon568.workers.dev')
    }
    expect(staged['public/_headers'](readFileSync('public/_headers', 'utf8'))).toMatch(/^\/\*\n  X-Robots-Tag: noindex, nofollow\n/m)
    expect(staged['public/_headers'](readFileSync('public/_headers', 'utf8')).match(/noindex, nofollow/g)).toHaveLength(1)
  })
})
