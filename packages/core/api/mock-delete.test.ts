import { describe, expect, it } from 'vitest'
import { signedFetch as mockFetch, setMockPersona, setMockSwitches } from '@web/testing/mock'

const read = async <T>(response: Response) => (await response.json()) as T

const conversations = async () => {
  const response = await mockFetch('http://localhost/api/v1/conversations?audience=EMPLOYER')
  return (await read<{ data: { id: string }[] }>(response)).data
}

const remove = (id: string) => mockFetch(`http://localhost/api/v1/conversations/${id}`, { method: 'DELETE' })

describe('conversation delete mock', () => {
  it('lets an admin delete a conversation and drops it from the list', async () => {
    setMockPersona('employer-pro')
    const [first] = await conversations()
    expect(first).toBeDefined()

    const response = await remove(first!.id)

    expect(response.status).toBe(204)
    expect((await conversations()).some((item) => item.id === first!.id)).toBe(false)
  })

  it('refuses a member and keeps the conversation', async () => {
    setMockPersona('employer-ultra')
    setMockSwitches('chat-member')
    try {
      const [first] = await conversations()
      expect(first).toBeDefined()

      const response = await remove(first!.id)

      expect(response.status).toBe(403)
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe('FORBIDDEN')
      expect((await conversations()).some((item) => item.id === first!.id)).toBe(true)
    } finally {
      setMockSwitches(null)
    }
  })

  it('returns 404 for a conversation that is already gone', async () => {
    setMockPersona('employer-pro')
    const response = await remove('missing')
    expect(response.status).toBe(404)
  })
})