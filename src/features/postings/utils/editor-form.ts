import { CAREER_RANGES } from '../constants'

const BULLET = '· '

export const stripBullets = (text: string) =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*[·•]\s?/, '').trim())
    .filter(Boolean)

export const withBullets = (text: string) => stripBullets(text).map((line) => BULLET + line).join('\n')

export const nextBullet = (value: string, at: number) => ({
  value: `${value.slice(0, at)}\n${BULLET}${value.slice(at)}`,
  caret: at + 1 + BULLET.length,
})

export const careerRangeOf = (careerMin: number) =>
  [...CAREER_RANGES].reverse().find((range) => careerMin >= range.min) ?? CAREER_RANGES[0]

export const BULLET_LINES_MAX = 50
export const BULLET_LINE_MAX = 500

export const bulletProblem = (text: string): string | null => {
  const lines = stripBullets(text)
  if (lines.length > BULLET_LINES_MAX) return `${BULLET_LINES_MAX}줄까지 적을 수 있어요.`
  const long = lines.findIndex((line) => [...line].length > BULLET_LINE_MAX)
  return long < 0 ? null : `${long + 1}번째 줄이 ${BULLET_LINE_MAX}자를 넘어요.`
}
