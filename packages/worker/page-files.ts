type Assets = { ASSETS: { fetch: (input: string) => Promise<Response> } }

const tag = (href: string) =>
  href.endsWith('.css') ? `<link rel="preload" as="style" crossorigin href="${href}">` : `<link rel="modulepreload" crossorigin href="${href}">`

export const createPageFiles = () => {
  let files: Record<string, string[]> | undefined
  return async (env: Assets, url: URL, path: string | undefined) => {
    try {
      if (!files) {
        const answer = await env.ASSETS.fetch(new URL('/page-files.json', url).href)
        const parsed: unknown = answer.ok ? await answer.json() : null
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return ''
        files = parsed as Record<string, string[]>
      }
      return path && Object.hasOwn(files, path) ? files[path]!.map(tag).join('') : ''
    } catch {
      return ''
    }
  }
}
