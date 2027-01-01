import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import headersFile from '../../public/_headers?raw'
import { createHandler } from './handler'
import { fetchPosting, fetchPostings, fetchShownList, fetchShownPosting } from './postings'

const posting = { id: '22222222-2222-4222-8222-222222222212', title: '백엔드', company: '푸시', description: '설명', imageUrl: null, requirements: [], createdAt: '2026-12-01T00:00:00Z', employmentType: 'full_time', status: 'OPEN', deadline: '2026-12-31' }

const edge = () => {
  const items = new Map<string, { text: string; headers: Headers; until: number }>()
  return {
    default: {
      match: async (key: string) => {
        const item = items.get(key)
        return item && Date.now() < item.until ? new Response(item.text, { headers: item.headers }) : undefined
      },
      put: async (key: string, response: Response) => {
        const seconds = Number(/max-age=(\d+)/.exec(response.headers.get('Cache-Control') ?? '')?.[1])
        items.set(key, { text: await response.text(), headers: response.headers, until: Date.now() + seconds * 1000 })
      },
    },
  }
}

const api = (answer: () => Response) => {
  const read = vi.fn(async () => answer())
  vi.stubGlobal('fetch', read)
  return read
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T00:00:00+09:00') })
  vi.stubGlobal('caches', edge())
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('posting answers kept in the server part', () => {
  it('reads one posting and the list once in 30 seconds', async () => {
    const read = api(() => Response.json({ data: posting }))
    await fetchPosting(posting.id)
    vi.advanceTimersByTime(29_000)
    expect((await fetchShownPosting(posting.id)).data?.title).toBe('백엔드')
    expect(read).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1_000)
    await fetchPosting(posting.id)
    expect(read).toHaveBeenCalledTimes(2)

    const list = api(() => Response.json({ data: [posting] }))
    await fetchPostings(30)
    expect((await fetchPostings(30)).data).toHaveLength(1)
    expect(list).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['404', () => new Response(null, { status: 404 })],
    ['429', () => new Response(null, { status: 429 })],
    ['500', () => new Response(null, { status: 500 })],
    ['a body that is not a posting', () => Response.json({ data: {} })],
  ])('does not keep %s', async (_, answer) => {
    const read = api(answer)
    await fetchPosting(posting.id)
    await fetchPosting(posting.id)
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('still answers when the cache fails', async () => {
    const broken = async () => {
      throw new Error('cache')
    }
    vi.stubGlobal('caches', { default: { match: broken, put: broken } })
    api(() => Response.json({ data: posting }))
    expect((await fetchPosting(posting.id)).data?.title).toBe('백엔드')
  })

  it('checks the deadline when the page is made, not when the answer was read', async () => {
    const read = api(() => Response.json({ data: { ...posting, deadline: '2026-12-26' } }))
    const handler = createHandler(headersFile, () => '<template>first view</template>')
    const env = { ASSETS: { fetch: async () => new Response('<html><head></head><body><div id="root"></div></body></html>') } }
    const open = async () => (await handler.fetch(new Request(`https://push.example/postings/${posting.id}`), env)).text()
    vi.setSystemTime(new Date('2026-12-26T23:59:50+09:00'))
    expect(await open()).toContain('first view')
    vi.setSystemTime(new Date('2026-12-27T00:00:10+09:00'))
    expect(await open()).not.toContain('first view')
    expect(read).toHaveBeenCalledTimes(1)
  })
})

describe('the kept list of the first view', () => {
  const list = (title: string) => () => Response.json({ data: [{ ...posting, title }], page: { hasMore: false } })
  const later: Promise<unknown>[] = []
  const shown = async () => (await fetchShownList((work) => void later.push(work)))?.data[0]?.title
  beforeEach(() => void (later.length = 0))

  it('is shown at once when old and read again behind the answer', async () => {
    api(list('old'))
    await shown()
    vi.advanceTimersByTime(31_000)
    let answer = (_: Response) => {}
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))))
    expect(await shown()).toBe('old')
    answer(list('new')())
    await Promise.all(later)
    expect(await shown()).toBe('new')
  })

  it('stays when the reading behind it fails', async () => {
    api(list('old'))
    await shown()
    vi.advanceTimersByTime(31_000)
    api(() => new Response(null, { status: 500 }))
    await shown()
    await Promise.all(later)
    expect(await shown()).toBe('old')
  })

  it('is waited for after 600 seconds', async () => {
    api(list('old'))
    await shown()
    vi.advanceTimersByTime(601_000)
    api(list('new'))
    expect(await shown()).toBe('new')
    expect(later).toHaveLength(0)
  })
})

describe('a posting with a very long list of broken entries', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is answered after reading no more entries than it keeps', async () => {
    const requirements = Array<number>(1_000_000).fill(1)
    api(() => Response.json({ data: { ...posting, requirements } }))
    const before = process.memoryUsage().heapUsed
    const result = await fetchPosting(posting.id)
    expect(result).toMatchObject({ status: 200, data: { requirements: [] } })
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(200 * 1024 * 1024)
  })
})
