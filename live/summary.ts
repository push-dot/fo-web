import { stripVTControlCharacters } from 'node:util'

export const failureLine = (title: string, message: string | undefined) => {
  const reason = stripVTControlCharacters(message ?? 'failed').split('\n')[0]!.replace(/^Error: /, '')
  return `- ${title}: ${reason}`
}
