import type { Source } from '@push/api-client'
import { allSources, archivedDocs, documentRevisions, failure, json, mockSwitch, pushDocument, readForm, readJson, removeSource, routeTail, seedSources, slicePage, uploadedSources } from './core'

export const handleLibrary = async (method: string, url: URL, pathname: string, input: RequestInfo | URL, init?: RequestInit) => {
  const tail = routeTail(pathname)
  if (method === 'POST' && tail === '/uploads/images') {
    return json(200, { data: { key: `img-${Date.now()}`, url: '/api/v1/uploads/images/mock.png', maskedKinds: [] } })
  }
  if (method === 'POST' && tail === '/sources') {
    if (mockSwitch('docs-unreadable')) {
      return failure(422, 'UNREADABLE_SOURCE', '글자를 읽을 수 없는 파일이에요', { field: 'file', reason: 'SCANNED_PAGE' })
    }
    const form = await readForm(input, init)
    const file = form?.get('file')
    const named = typeof File !== 'undefined' && file instanceof File
    const source: Source = {
      id: `src-up-${uploadedSources.length + 1}`,
      fileName: named ? file.name : '이력서.pdf',
      mimeType: named && file.type ? file.type : 'application/pdf',
      size: named ? file.size : 1024,
      sha256: 'upload',
      status: 'READY',
      originalRemovedReason: null,
      createdAt: new Date().toISOString(),
    }
    uploadedSources.unshift(source)
    return json(200, { data: { ...source, maskedKinds: [] } })
  }
  const sourceMatch = tail.match(/^\/sources\/([^/]+)$/)
  if (sourceMatch) {
    const found = allSources().find((item) => item.id === sourceMatch[1])
    if (!found) return json(404, { error: { code: 'NOT_FOUND', message: '서류를 찾지 못했어요' } })
    if (method === 'GET') return json(200, { data: found })
    if (method === 'DELETE') {
      removeSource(found.id)
      return new Response(null, { status: 204 })
    }
    if (method === 'PATCH') {
      const payload = await readJson(input, init)
      if (typeof payload.fileName === 'string' && payload.fileName.trim()) found.fileName = payload.fileName.trim()
      return json(200, { data: found })
    }
  }
  if (method === 'GET' && tail === '/documents') {
    const kind = url.searchParams.get('kind')
    const data = allSources().filter((item) => item.kind === 'AI_MADE').map((item) => pushDocument(item)).filter((item) => !kind || item.kind === kind)
    return json(200, slicePage(url, data, (item) => item.id, false))
  }
  const documentMatch = tail.match(/^\/documents\/([^/]+)(\/archive|\/restore|\/versions\/[^/]+\/export)?$/)
  if (documentMatch) {
    const [, rawId = '', sub] = documentMatch
    const id = decodeURIComponent(rawId)
    const archived = archivedDocs.get(id)
    const found = allSources().find((item) => item.id === id && item.kind === 'AI_MADE') ?? archived?.source
    if (!found || found.kind !== 'AI_MADE') return json(404, { error: { code: 'NOT_FOUND', message: 'resource not found' } })
    if (method === 'GET' && !sub) return json(200, { data: pushDocument(found) })
    if (method === 'GET' && sub?.endsWith('/export')) {
      return new Response(new Blob([`%PDF-1.4 mock ${found.fileName}`], { type: 'application/pdf' }), {
        status: 200,
        headers: { 'content-type': 'application/pdf' },
      })
    }
    const payload = await readJson(input, init)
    const revision = documentRevisions.get(found.id) ?? 1
    if (payload.expectedRevision !== revision) {
      return json(409, { error: { code: 'REVISION_CONFLICT', message: 'resource was modified', details: { currentRevision: revision } } })
    }
    if (method === 'POST' && sub === '/archive') {
      documentRevisions.set(found.id, revision + 1)
      const list = uploadedSources.includes(found) ? uploadedSources : seedSources
      removeSource(found.id)
      archivedDocs.set(found.id, { source: found, list })
      return json(200, { data: pushDocument(found, 'ARCHIVED') })
    }
    if (method === 'POST' && sub === '/restore') {
      if (!archived) return json(200, { data: pushDocument(found) })
      documentRevisions.set(found.id, revision + 1)
      archived.list.unshift(archived.source)
      archivedDocs.delete(found.id)
      return json(200, { data: pushDocument(found) })
    }
    if (method === 'PATCH' && !sub && typeof payload.title === 'string' && payload.title.trim()) {
      documentRevisions.set(found.id, revision + 1)
      found.fileName = payload.title.trim()
      return json(200, { data: pushDocument(found) })
    }
  }
  return null
}
