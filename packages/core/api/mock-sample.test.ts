import { describe, expect, it } from 'vitest'
import { APPLY_CONSENT } from '@push/shared'
import { signedFetch as mockFetch, setMockSwitches } from '@web/testing/mock'

const API = 'http://localhost/api/v1'

const get = async <T>(path: string) => (await (await mockFetch(`${API}${path}`)).json()) as T

const apply = (id: string, sourceIds: string[] = []) =>
  mockFetch(`${API}/postings/${id}/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documentIds: [], sourceIds, companyConsent: { agreed: true, version: APPLY_CONSENT.version } }),
  })

describe('sample posting mock', () => {
  it('marks exactly one listed posting as a sample and marks every other one as not a sample', async () => {
    const page = await get<{ data: { id: string; isSample?: boolean }[] }>('/postings?limit=100')
    const samples = page.data.filter((item) => item.isSample === true)

    expect(samples.map((item) => item.id)).toEqual(['p14'])
    expect(page.data.filter((item) => item.isSample === false)).toHaveLength(page.data.length - 1)
  })

  it('returns isSample on the detail and rejects an application with SAMPLE_POSTING', async () => {
    const detail = await get<{ data: { id: string; isSample?: boolean } }>('/postings/p14')
    expect(detail.data.isSample).toBe(true)

    const response = await apply('p14')
    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toMatchObject({ error: { code: 'SAMPLE_POSTING' } })
  })

  it('still accepts an application for a normal posting', async () => {
    const response = await apply('p1')
    expect(response.status).toBe(200)
  })

  it('marks a withdrawn application on the posting and refuses to apply again', async () => {
    const response = await mockFetch(`${API}/postings/p15`, { headers: { Authorization: 'Bearer mock-access' } })
    const detail = (await response.json()) as { data: { id: string; applied: boolean; applicationWithdrawn?: boolean } }
    expect(detail.data).toMatchObject({ id: 'p15', applied: true, applicationWithdrawn: true })

    const applyResponse = await apply('p15')
    expect(applyResponse.status).toBe(409)
    await expect(applyResponse.json()).resolves.toMatchObject({ error: { code: 'APPLICATION_WITHDRAWN' } })
  })

  it('marks a file whose original was removed and rejects applying with it', async () => {
    setMockSwitches('docs-removed')
    try {
      const page = await get<{
        data: { id: string; mimeType: string; originalRemovedReason?: string; textQuality?: string }[]
      }>('/sources')
      const removed = page.data.find((item) => item.id === 'src-removed')
      expect(removed).toMatchObject({
        mimeType: 'text/plain',
        originalRemovedReason: 'RESIDENT_NUMBER',
        textQuality: 'READABLE',
      })

      const response = await apply('p1', ['src-removed'])
      expect(response.status).toBe(409)
      await expect(response.json()).resolves.toMatchObject({
        error: { code: 'FILE_ORIGINAL_REMOVED', details: { sourceId: 'src-removed' } },
      })
    } finally {
      setMockSwitches(null)
    }
  })
})
