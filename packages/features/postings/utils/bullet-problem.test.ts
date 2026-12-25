import { expect, it } from 'vitest'
import { bulletProblem } from './editor-form'

it('names the limit the server would refuse', () => {
  expect(bulletProblem(`· ${'가'.repeat(500)}\n\n· 나`)).toBeNull()
  expect(bulletProblem(Array(51).fill('· 가').join('\n'))).toBe('50줄까지 적을 수 있어요.')
  expect(bulletProblem(`· 가\n· ${'가'.repeat(501)}`)).toBe('2번째 줄이 500자를 넘어요.')
})
