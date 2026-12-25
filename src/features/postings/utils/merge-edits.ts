import { EDITOR_FIELDS } from '../constants'

export const mergeEdits = <T extends object>(base: T, mine: T, theirs: T) => {
  const merged = { ...theirs }
  const both: string[] = []
  for (const [label, keys] of EDITOR_FIELDS) {
    const read = (form: T) => JSON.stringify(keys.map((key) => form[key as keyof T] ?? null))
    if (read(mine) === read(base)) continue
    for (const key of keys) Object.assign(merged, { [key]: mine[key as keyof T] })
    if (read(theirs) !== read(base) && read(theirs) !== read(mine)) both.push(label)
  }
  return { merged, both }
}
