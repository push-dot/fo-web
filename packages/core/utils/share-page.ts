import { copyText } from './copy-text'

export const sharePage = async (data: { url: string; title?: string }) => {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(data)
      return null
    } catch (error) {
      if ((error as Error).name === 'AbortError') return null
    }
  }
  return copyText(data.url)
}
