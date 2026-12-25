import { reportError } from '../monitoring'

let reported = false
const reportUncopied = (cause: string) => {
  if (reported) return
  reported = true
  reportError(new Error(`text not copied: ${cause}`))
}

export const copyText = async (text: string): Promise<boolean> => {
  let cause = 'refused'
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch (error) {
    cause = (error as Error).name
  }
  const area = document.createElement('textarea')
  try {
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.append(area)
    area.select()
    if (document.execCommand('copy')) return true
  } catch (error) {
    cause = (error as Error).name
  } finally {
    area.remove()
  }
  reportUncopied(cause)
  return false
}
