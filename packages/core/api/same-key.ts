import { ApiError, type DataEnvelope, type RequestOptions } from '@push/api-client'
import { http } from './client'
import { CONFLICT_RETRIES, CONFLICT_WAIT_MS, SAME_KEY_MS } from './constants'

type Upload = { bytes: Blob; type: string }
type Slot = { entry: string; key: string; at: number; upload?: Promise<Upload> }

const slots = new Map<string, Slot>()

export const slotFor = (path: string, entry: string) => {
  const last = slots.get(path)
  if (last && last.entry === entry && Date.now() - last.at < SAME_KEY_MS) return last
  const slot: Slot = { entry, key: globalThis.crypto.randomUUID(), at: Date.now() }
  slots.set(path, slot)
  return slot
}

export const dropSlot = (path: string) => void slots.delete(path)

const stillRunning = (error: unknown) => error instanceof ApiError && error.code === 'IDEMPOTENCY_CONFLICT'

export const unanswered = (error: unknown) => error instanceof ApiError && (error.status === 0 || error.status >= 500)

const post = async <T>(path: string, options: RequestOptions): Promise<T> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const answer = await http.post<T>(path, options)
      dropSlot(path)
      return answer
    } catch (error) {
      if (!stillRunning(error)) {
        if (!unanswered(error)) dropSlot(path)
        throw error
      }
      if (attempt >= CONFLICT_RETRIES) throw new ApiError('still running', 'NETWORK_ERROR', 0)
      await new Promise((resolve) => setTimeout(resolve, CONFLICT_WAIT_MS))
    }
  }
}

export const sameKeyPost = <T>(path: string, body: unknown): Promise<T> =>
  post<T>(path, { body, idempotencyKey: slotFor(path, JSON.stringify(body)).key })

export const sameKeyData = async <T>(path: string, body: unknown) => (await sameKeyPost<DataEnvelope<T>>(path, body)).data

const fileMark = (value: FormDataEntryValue) => (typeof value === 'string' ? value : [value.name, value.size, value.lastModified])

const firstEncoding = async (form: FormData): Promise<Upload> => {
  const encoded = new Response(form)
  return { type: encoded.headers.get('Content-Type') ?? '', bytes: await encoded.blob() }
}

export const sameKeyForm = async <T>(path: string, form: FormData) => {
  const slot = slotFor(path, JSON.stringify([...form].map(([name, value]) => [name, fileMark(value)])))
  const { bytes, type } = await (slot.upload ??= firstEncoding(form))
  const options = { form: bytes as Blob & FormData, headers: { 'Content-Type': type }, idempotencyKey: slot.key }
  return (await post<DataEnvelope<T>>(path, options)).data
}
