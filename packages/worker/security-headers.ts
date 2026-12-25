const isSkipped = (line: string) => !line.trim() || line.trim().startsWith('#')

export const headersFor = (file: string, pattern: string) => {
  const rules: (readonly [string, string])[] = []
  let current = ''
  for (const line of file.split(/\r?\n/)) {
    if (isSkipped(line)) continue
    if (!/^\s/.test(line)) {
      current = line.trim()
      continue
    }
    const colon = line.indexOf(':')
    if (current === pattern && colon > 0) rules.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()])
  }
  return rules
}
