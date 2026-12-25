import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { waitForRelease } from './release'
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

describe('the deploy workflow', () => {
  const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8')

  it('checks the live site after the deploy with the entry that was built', () => {
    const job = workflow.slice(workflow.indexOf('\n  live-check:'))
    expect(job).toContain('needs: deploy')
    expect(job).toContain('LIVE_ENTRY: ${{ needs.deploy.outputs.entry }}')
    expect(job).toContain('playwright test -c site/live/playwright.config.ts')
    expect(job).not.toContain('secrets.')
  })
})
