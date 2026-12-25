import { BROWSER_AGENT, EXPECTED_ENTRY, EXPECTED_VERSION, RELEASED, sideUrl, RELEASE_ANSWERS_IN_A_ROW, RELEASE_PAUSE_MS, RELEASE_URLS, RELEASE_WAIT_MS } from './constants'
import { waitForApps, waitForRelease, type Probe } from './release'

const headers = { 'User-Agent': BROWSER_AGENT }

const probe = (base: string): Probe => async () => {
  const signal = AbortSignal.timeout(10_000)
  const page = await fetch(`${base}/`, { headers, signal })
  const html = await page.text()
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]!)
  const answers = await Promise.all(files.map((file) => fetch(`${base}${file}`, { method: 'HEAD', headers, signal })))
  return {
    entry: files.find((file) => /\/index-[^/]*\.js$/.test(file))?.slice(1),
    served: page.ok && answers.every((answer) => answer.ok),
  }
}

const globalSetup = async () => {
  await waitForApps(RELEASED, (app) => sideUrl(app as 'personal' | 'company'), {
    expected: EXPECTED_VERSION,
    inARow: RELEASE_ANSWERS_IN_A_ROW,
    timeoutMs: RELEASE_WAIT_MS,
    pauseMs: RELEASE_PAUSE_MS,
  })
  for (const base of RELEASE_URLS) {
    const entry = await waitForRelease(probe(base), {
      expected: EXPECTED_ENTRY,
      inARow: RELEASE_ANSWERS_IN_A_ROW,
      timeoutMs: RELEASE_WAIT_MS,
      pauseMs: RELEASE_PAUSE_MS,
    })
    console.log(`checking ${base} with ${entry}`)
  }
}

export default globalSetup
