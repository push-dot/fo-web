export type Probe = () => Promise<{ entry: string | undefined; served: boolean }>

export type Wait = { expected: string | undefined; inARow: number; timeoutMs: number; pauseMs: number }

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const waitForRelease = async (probe: Probe, { expected, inARow, timeoutMs, pauseMs }: Wait) => {
  const deadline = Date.now() + timeoutMs
  let count = 0
  let last: string | undefined
  let seen = 'no answer'
  while (Date.now() < deadline) {
    const answer = await probe().catch(() => ({ entry: undefined, served: false }))
    const matches = answer.served && answer.entry !== undefined && (expected === undefined || answer.entry === expected)
    count = matches ? (answer.entry === last ? count + 1 : 1) : 0
    last = matches ? answer.entry : undefined
    seen = answer.entry ? `${answer.entry}${answer.served ? '' : ' (file missing)'}` : 'no answer'
    if (count >= inARow) return answer.entry!
    await pause(pauseMs)
  }
  throw new Error(`release not answering everywhere after ${timeoutMs / 1000} s: expected ${expected ?? 'one version'}, last saw ${seen}`)
}
