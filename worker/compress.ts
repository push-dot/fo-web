import { constants, createGzip } from 'node:zlib'

type EncodedInit = ResponseInit & { headers: Headers; encodeBody?: 'manual' }

const acceptsGzip = (request: Request) => {
  const original = (request as { cf?: { clientAcceptEncoding?: string | null } }).cf?.clientAcceptEncoding
  const accepted = original ?? request.headers.get('Accept-Encoding') ?? ''
  return accepted.split(',').some((item) => {
    const [name, quality] = item.trim().split(/\s*;\s*q=/i)
    return name?.toLowerCase() === 'gzip' && Number(quality ?? 1) > 0
  })
}

const gzipInParts = (start: string, rest: Promise<string>) => {
  const zip = createGzip()
  return new ReadableStream<Uint8Array>({
    start: (controller) => {
      zip.on('data', (chunk: Uint8Array) => {
        if (!zip.destroyed) controller.enqueue(new Uint8Array(chunk))
      })
      zip.on('end', () => controller.close())
      zip.on('error', (error) => controller.error(error))
      zip.write(start)
      zip.flush(constants.Z_SYNC_FLUSH)
      void rest.then((end) => {
        if (!zip.destroyed) zip.end(end)
      })
    },
    cancel: () => void zip.destroy(),
  })
}

const inParts = (start: string, rest: Promise<string>) => {
  const encoder = new TextEncoder()
  let left = false
  return new ReadableStream<Uint8Array>({
    start: (controller) => {
      controller.enqueue(encoder.encode(start))
      void rest.then((end) => {
        if (left) return
        controller.enqueue(encoder.encode(end))
        controller.close()
      })
    },
    cancel: () => {
      left = true
    },
  })
}

export const streamedHtmlResponse = (request: Request, start: string, rest: Promise<string>, init: EncodedInit) => {
  const gzip = acceptsGzip(request)
  if (gzip) {
    init.headers.set('Content-Encoding', 'gzip')
    init.encodeBody = 'manual'
  }
  return new Response(gzip ? gzipInParts(start, rest) : inParts(start, rest), init)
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
