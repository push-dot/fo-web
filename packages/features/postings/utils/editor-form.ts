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

const BULLET_LINES_MAX = 50
const BULLET_LINE_MAX = 500

const DESCRIPTION_MAX = 50_000

export const descriptionProblem = (text: string): string | null => {
  const written = stripBullets(text).join('\n')
  if (!written) return '하는 일을 적어 주세요.'
  return [...written].length > DESCRIPTION_MAX ? `하는 일은 ${DESCRIPTION_MAX.toLocaleString('ko-KR')}자까지 적을 수 있어요.` : null
}

export const bulletProblem = (text: string): string | null => {
  const lines = stripBullets(text)
  if (lines.length > BULLET_LINES_MAX) return `${BULLET_LINES_MAX}줄까지 적을 수 있어요.`
  const long = lines.findIndex((line) => [...line].length > BULLET_LINE_MAX)
  return long < 0 ? null : `${long + 1}번째 줄이 ${BULLET_LINE_MAX}자를 넘어요.`
}
