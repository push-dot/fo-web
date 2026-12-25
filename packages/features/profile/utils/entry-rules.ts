import { CAREER_PROBLEM } from '../constants'
import { normalizeUrl } from './my-rules'

const MONTH = /^(19|20)\d{2}-(0[1-9]|1[0-2])$/

export const careerProblem = (start: string, end: string, today = new Date()) => {
  if ((start && !MONTH.test(start)) || (end && !MONTH.test(end))) return CAREER_PROBLEM.format
  if (start > `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`) return CAREER_PROBLEM.future
  return end && end < start ? CAREER_PROBLEM.order : null
}

export const linkOf = (value: string) => {
  const url = normalizeUrl(value)
  if (!url || /\s/.test(url)) return null
  try {
    return new URL(url).hostname.includes('.') ? url : null
  } catch {
    return null
  }
}
