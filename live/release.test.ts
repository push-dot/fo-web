import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { waitForApps, waitForRelease } from './release'
import { failureLine } from './summary'

const answers = (...entries: (string | null)[]) => {
  let index = 0
  return async () => {
    const entry = entries[Math.min(index++, entries.length - 1)]
    if (entry === null) throw new Error('offline')
    return { entry, served: true }
  }
}

const wait = { inARow: 3, timeoutMs: 200, pauseMs: 1 }

describe('waiting for a release', () => {
  it('passes only after the new entry answered several times in a row', async () => {
    const probe = answers('old', 'new', 'new', 'old', null, 'new', 'new', 'new')
    await expect(waitForRelease(probe, { ...wait, expected: 'new' })).resolves.toBe('new')
  })

  it('takes any entry that stays the same when none is expected', async () => {
    await expect(waitForRelease(answers('a', 'b', 'b', 'b'), { ...wait, expected: undefined })).resolves.toBe('b')
  })

  it('names what it last saw when the release never arrives', async () => {
    await expect(waitForRelease(answers('old'), { ...wait, expected: 'new' })).rejects.toThrow('expected new, last saw old')
  })
})

describe('the job summary', () => {
  it('puts the address and the reason in one line', () => {
    expect(failureLine('/terms answers', 'Error: status 500\n\nExpected: 200')).toBe('- /terms answers: status 500')
  })
})

const liveJob = (name: string) => {
  const workflow = readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')
  return workflow.slice(workflow.indexOf('\n  live-check:'))
}

describe('the deploy workflow', () => {
  it('checks that the way back answers with the entry that was built, and asks nothing of the app hosts', () => {
    const job = liveJob('deploy')
    expect(job).toContain('needs: deploy')
    expect(job).toContain('LIVE_ENTRY: ${{ needs.deploy.outputs.entry }}')
    expect(job).toContain('LIVE_URL: https://push-fo-web.youngjoon568.workers.dev\n')
    expect(job).toContain('playwright test -c site/live/way-back.config.ts')
    expect(job).not.toContain('LIVE_HOSTS')
    expect(job).not.toMatch(/(personal|company)\./)
    expect(job).not.toContain('secrets.')
  })
})

describe('the release of the apps', () => {
  const marks = (versions: Record<string, string>) => {
    const asked: string[] = []
    const get = (async (url: string | URL | Request) => {
      const app = new URL(String(url)).hostname.split('.')[0]!
      asked.push(app)
      return Response.json({ app, version: versions[app] })
    }) as typeof fetch
    return { asked, get }
  }
  const urlOf = (app: string) => `https://${app}.example.com`

  it('gives the live check the released apps and the commit', () => {
    const job = liveJob('deploy-apps')
    expect(job).toContain('LIVE_RELEASED: ${{ needs.which.outputs.apps }}')
    expect(job).toContain('LIVE_VERSION: ${{ github.sha }}')
  })

  it('waits for the new version of a released app and never asks the other one', async () => {
    const { asked, get } = marks({ company: 'new', personal: 'old' })
    await waitForApps(['company'], urlOf, { ...wait, expected: 'new' }, get)
    expect([...new Set(asked)]).toEqual(['company'])
  })

  it('fails while a released app still answers with the old version', async () => {
    const { get } = marks({ company: 'new', personal: 'old' })
    await expect(waitForApps(['company', 'personal'], urlOf, { ...wait, expected: 'new' }, get)).rejects.toThrow('expected new, last saw old')
  })

  it('refuses to check released apps without a version', async () => {
    await expect(waitForApps(['company'], urlOf, { ...wait, expected: undefined })).rejects.toThrow('no version')
  })
})
