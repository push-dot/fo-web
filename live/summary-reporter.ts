import { appendFileSync } from 'node:fs'
import type { FullResult, Reporter, TestCase, TestError, TestResult } from '@playwright/test/reporter'
import { BASE_URL } from './constants'
import { failureLine } from './summary'

class SummaryReporter implements Reporter {
  private lines: string[] = []

  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === 'passed' || result.status === 'skipped' || result.retry < test.retries) return
    this.lines.push(failureLine(test.title, result.error?.message))
  }

  onError(error: TestError) {
    this.lines.push(failureLine(BASE_URL, error.message))
  }

  onEnd(result: FullResult) {
    if (result.status === 'timedout') this.lines.push(failureLine(BASE_URL, 'the check ran out of time'))
    const verdict = result.status === 'passed' ? 'passed' : 'failed'
    const summary = [`### Live check of ${BASE_URL} ${verdict}`, ...this.lines, ''].join('\n')
    const file = process.env.GITHUB_STEP_SUMMARY
    if (file) appendFileSync(file, summary)
    else console.log(summary)
  }
}

export default SummaryReporter
