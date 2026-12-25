export const digitsOf = (value: string) => value.replace(/\D/g, '')

const grouped = (value: string, limit: number, sizes: number[], separator: string) => {
  const digits = digitsOf(value).slice(0, limit)
  const parts: string[] = []
  let cursor = 0
  sizes.forEach((size) => {
    if (cursor >= digits.length) return
    parts.push(digits.slice(cursor, cursor + size))
    cursor += size
  })
  return parts.join(separator)
}

export const formatBno = (value: string) => grouped(value, 10, [3, 2, 5], '-')

export const formatStartDt = (value: string) => grouped(value, 8, [4, 2, 2], '. ')

export const realDate = (digits: string) => {
  const [year, month, day] = [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)].map(Number)
  const date = new Date(Date.UTC(year ?? 0, (month ?? 0) - 1, day))
  return digits.length === 8 && date.getUTCMonth() === (month ?? 0) - 1 && date.getUTCDate() === day
}
