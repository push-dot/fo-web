import type { FullResult, Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter'

export default class StepReporter implements Reporter {
  onStepEnd(_test: TestCase, _result: TestResult, step: TestStep) {
    if (step.category === 'test.step') process.stdout.write(`${step.error ? 'FAILED' : 'ok'}: ${step.title}\n`)
  }

  onEnd(result: FullResult) {
    process.stdout.write(`main paths ${result.status}\n`)
  }

  printsToStdio() {
    return true
  }
}
