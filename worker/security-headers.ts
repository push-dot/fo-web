export const headersFor = (file: string, pattern: string) => {
  const lines = file.split('\n')
  const start = lines.indexOf(pattern)
  if (start === -1) return []
  const block = lines.slice(start + 1)
  const end = block.findIndex((line) => !/^\s+\S/.test(line))
  return block.slice(0, end === -1 ? undefined : end).map((line) => {
    const [name = '', ...value] = line.trim().split(':')
    return [name, value.join(':').trim()] as const
  })
}
