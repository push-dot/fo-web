import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const bin = mkdtempSync(join(tmpdir(), 'staging-age-'))
for (const [name, body] of [
  ['curl', 'case "$*" in *release.json*) printf \'{"app":"x","version":"%s"}\' "$SERVED" ;; esac'],
  ['pnpm', 'echo main paths ran'],
]) {
  writeFileSync(join(bin, name!), `#!/bin/sh\n${body}\n`)
  chmodSync(join(bin, name!), 0o755)
}
afterAll(() => rmSync(bin, { recursive: true }))

const run = (served: string, ref = 'refs/heads/develop') =>
  execFileSync('sh', ['scripts/staging-main-paths.sh'], { encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, SERVED: served, GITHUB_REF: ref, GITHUB_SHA: 'new' } })

describe('the age of staging before the main paths', () => {
  it('says nothing when both hosts name the develop commit', () => {
    expect(run('new')).toBe('main paths ran\n')
  })

  it('warns for each host that names another commit, and still runs the paths', () => {
    const out = run('old')
    expect(out.match(/^staging is older than develop: /gm)).toHaveLength(2)
    expect(out).toContain('main paths ran')
  })

  it('compares nothing for another branch', () => {
    expect(run('old', 'refs/heads/topic')).toBe('main paths ran\n')
  })
})
