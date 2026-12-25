type EncodedInit = ResponseInit & { headers: Headers; encodeBody?: 'manual' }

const acceptsGzip = (request: Request) => {
  const original = (request as { cf?: { clientAcceptEncoding?: string | null } }).cf?.clientAcceptEncoding
  const accepted = original || request.headers.get('Accept-Encoding') || ''
  return accepted.split(',').some((item) => {
    const [name, quality] = item.trim().split(/\s*;\s*q=/i)
    return name?.toLowerCase() === 'gzip' && Number(quality ?? 1) > 0
  })
}

export const htmlResponse = (request: Request, html: string, init: EncodedInit) => {
  const gzip = acceptsGzip(request)
  if (gzip) {
    init.headers.set('Content-Encoding', 'gzip')
    init.encodeBody = 'manual'
  }
  if (request.method === 'HEAD') return new Response(null, init)
  return new Response(gzip ? new Blob([html]).stream().pipeThrough(new CompressionStream('gzip')) : html, init)
}
