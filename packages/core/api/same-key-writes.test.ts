import { ApiError, type RequestOptions } from '@push/api-client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { http } from './client'
import { conversationsStream, sourcesUpload } from './operations'

const lost = new ApiError('network error', 'NETWORK_ERROR', 0)

const upload = (name: string) => {
  const form = new FormData()
  form.set('file', new File(['resume'], name, { lastModified: 1 }))
  form.set('kind', 'resume')
  return form
}

const bytesOf = (form: unknown) => (form as Blob).text()

describe('a write that is not JSON keeps its key after a lost answer', () => {
  beforeEach(() => vi.restoreAllMocks())
  afterEach(() => vi.restoreAllMocks())

  it('sends a file again with the same key and the same bytes', async () => {
    const post = vi.spyOn(http, 'post').mockRejectedValueOnce(lost).mockResolvedValue({ data: { id: 's1' } })
    await expect(sourcesUpload(upload('a.pdf'))).rejects.toBe(lost)
    await sourcesUpload(upload('a.pdf'))
    await sourcesUpload(upload('a.pdf'))
    const [first, second, third] = post.mock.calls.map(([, options]) => options) as [RequestOptions, RequestOptions, RequestOptions]
    expect(second.idempotencyKey).toBe(first.idempotencyKey)
    expect(await bytesOf(second.form)).toBe(await bytesOf(first.form))
    expect(second.headers?.['Content-Type']).toContain('multipart/form-data; boundary=')
    expect(third.idempotencyKey).not.toBe(first.idempotencyKey)
  })

  it('arrives as a form the server can read', async () => {
    const seen: FormData[] = []
    vi.stubGlobal('fetch', async (request: Request) => {
      seen.push(await request.formData())
      return Response.json({ data: { id: 's1' } }, { status: 201 })
    })
    await expect(sourcesUpload(upload('b.pdf'))).resolves.toEqual({ id: 's1' })
    expect(seen[0]?.get('kind')).toBe('resume')
    expect((seen[0]?.get('file') as File).name).toBe('b.pdf')
    vi.unstubAllGlobals()
  })

  it('sends a chat message again with the same key until an answer starts', async () => {
    const frame = () => new Response('data: {"type":"status","seq":1}\n\n')
    const raw = vi.spyOn(http, 'raw').mockRejectedValueOnce(lost).mockImplementation(async () => frame())
    const say = async () => {
      for await (const event of conversationsStream('c1', { text: '안녕하세요', accessMode: 'ASK' as never })) void event
    }
    await expect(say()).rejects.toBe(lost)
    await say()
    await say()
    const keys = raw.mock.calls.map(([, , options]) => options?.idempotencyKey)
    expect(keys[1]).toBe(keys[0])
    expect(keys[2]).not.toBe(keys[0])
  })
})
