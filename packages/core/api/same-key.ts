import { ApiError, type DataEnvelope } from '@push/api-client'
import { http } from './client'
import { CONFLICT_RETRIES, CONFLICT_WAIT_MS, SAME_KEY_MS } from './constants'

type Slot = { entry: string; key: string; at: number }

const slots = new Map<string, Slot>()

const slotFor = (path: string, entry: string) => {
  const last = slots.get(path)
  if (last && last.entry === entry && Date.now() - last.at < SAME_KEY_MS) return last
  const slot = { entry, key: globalThis.crypto.randomUUID(), at: Date.now() }
  slots.set(path, slot)
  return slot
}

const stillRunning = (error: unknown) => error instanceof ApiError && error.code === 'IDEMPOTENCY_CONFLICT'

const unanswered = (error: unknown) => error instanceof ApiError && (error.status === 0 || error.status >= 500)

export const sameKeyPost = async <T>(path: string, body: unknown): Promise<T> => {
  const slot = slotFor(path, JSON.stringify(body))
  for (let attempt = 0; ; attempt += 1) {
    try {
      const answer = await http.post<T>(path, { body, idempotencyKey: slot.key })
      slots.delete(path)
      return answer
    } catch (error) {
      if (!stillRunning(error)) {
        if (!unanswered(error)) slots.delete(path)
        throw error
      }
      if (attempt >= CONFLICT_RETRIES) throw new ApiError('still running', 'NETWORK_ERROR', 0)
      await new Promise((resolve) => setTimeout(resolve, CONFLICT_WAIT_MS))
    }
  }
}

export const sameKeyData = async <T>(path: string, body: unknown) => (await sameKeyPost<DataEnvelope<T>>(path, body)).data
