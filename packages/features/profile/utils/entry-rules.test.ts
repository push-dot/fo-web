import { describe, expect, it } from 'vitest'

import { CAREER_PROBLEM } from '../constants'
import { careerProblem, linkOf } from './entry-rules'

const today = new Date(2026, 11, 25)

describe('a career entry', () => {
  it('refuses dates that cannot be true', () => {
    expect(careerProblem('2027-01', '', today)).toBe(CAREER_PROBLEM.future)
    expect(careerProblem('2024-05', '2024-04', today)).toBe(CAREER_PROBLEM.order)
    expect(careerProblem('2024/5', '', today)).toBe(CAREER_PROBLEM.format)
    expect(careerProblem('1850-01', '', today)).toBe(CAREER_PROBLEM.format)
    expect(careerProblem('2026-12', '', today)).toBeNull()
    expect(careerProblem('2024-05', '2024-05', today)).toBeNull()
  })
})

describe('a link', () => {
  it('takes an address with or without https and refuses a word', () => {
    expect(linkOf('github.com/name')).toBe('https://github.com/name')
    expect(linkOf('http://example.org')).toBe('http://example.org')
    expect(linkOf('name')).toBeNull()
    expect(linkOf('my page.com')).toBeNull()
  })
})
