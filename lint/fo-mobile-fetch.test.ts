import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const loopOf = (workflow: string) => /for pause in [\s\S]*?\n +done\n/.exec(readFileSync(`.github/workflows/${workflow}.yml`, 'utf8'))?.[0] ?? ''

const run = (loop: string, failures: number) => {
  const script = `set -euo pipefail\ntries=0\ngit() { tries=$((tries + 1)); echo try; [ "$tries" -gt ${failures} ]; }\nsleep() { echo "wait $1"; }\n${loop}echo fetched\n`
  try {
    return { ok: true, log: execFileSync('bash', ['-c', script], { encoding: 'utf8' }).trim().split('\n') }
  } catch (error) {
    return { ok: false, log: String((error as { stdout: string }).stdout).trim().split('\n') }
  }
}

describe.each(['ci', 'deploy', 'deploy-apps'])('the fo-mobile fetch of %s.yml', (workflow) => {
  it('tries four times with 5, 15 and 30 seconds between, then fails', () => {
    expect(run(loopOf(workflow), 9)).toEqual({ ok: false, log: ['try', 'wait 5', 'try', 'wait 15', 'try', 'wait 30', 'try'] })
  })

  it('goes on as soon as one try works', () => {
    expect(run(loopOf(workflow), 1)).toEqual({ ok: true, log: ['try', 'wait 5', 'try', 'fetched'] })
  })
})
