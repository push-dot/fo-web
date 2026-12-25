import type { OfferMessage, Settings } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { CALENDAR_EVENTS } from './fixtures'
import { applications, blockList, blocks, calendarEvents, cantSend, consent, consentNow, employerPersona, failedReply, failure, googleIntegration, hubProfiles, json, meProfile, noticeBox, offerById, offerThreads, offerView, readJson, receivedOffers, respondedAt, revisionConflict, routeTail, sentOffers, setNoticeBox, settings, slicePage, setSettings, setConsent, setBlocks } from './core'

export const handleInbox = async (method: string, url: URL, pathname: string, input: RequestInfo | URL, init?: RequestInit) => {
  const tail = routeTail(pathname)
  if (method === 'GET' && tail === '/applications') {
    return json(200, slicePage(url, applications, (item) => item.id, false))
  }
  const withdrawn = method === 'PATCH' ? /^\/applications\/([^/]+)$/.exec(tail)?.[1] : undefined
  if (withdrawn) {
    const found = applications.find((item) => item.id === withdrawn)
    if (!found) return failure(404, 'NOT_FOUND', '찾는 내용이 없어요')
    const { expectedRevision } = await readJson(input, init)
    if (expectedRevision !== found.revision) return revisionConflict(found.revision)
    found.stage = 'WITHDRAWN'
    found.revision += 1
    return json(200, { data: found })
  }
  const sent = method === 'GET' ? /^\/applications\/([^/]+)\/sent$/.exec(tail)?.[1] : undefined
  if (sent) {
    const found = applications.find((item) => item.id === sent)
    if (!found) return failure(404, 'NOT_FOUND', '찾는 내용이 없어요')
    return json(200, { data: { copy: 'NONE', sentAt: found.appliedAt, documents: [], files: [], profile: null, contact: { displayName: meProfile.displayName, email: 'seojun.kim@gmail.com' } } })
  }
  const applied = method === 'GET' ? /^\/applications\/([^/]+)$/.exec(tail)?.[1] : undefined
  if (applied) {
    const found = applications.find((item) => item.id === applied)
    return found ? json(200, { data: found }) : failure(404, 'NOT_FOUND', '찾는 내용이 없어요')
  }
  if (method === 'GET' && tail === '/calendar/events') {
    const from = url.searchParams.get('from') ?? ''
    const to = url.searchParams.get('to') ?? ''
    const data = calendarEvents.filter((event) => (!from || event.startsAt >= from) && (!to || event.startsAt < to))
    return json(200, { data, page: { nextCursor: null, hasMore: false } })
  }
  if (method === 'GET' && tail === '/integrations/google') return json(200, { data: googleIntegration(true) })
  if (method === 'POST' && tail === '/calendar/events') {
    const payload = await readJson(input, init)
    const now = new Date().toISOString()
    const created: (typeof calendarEvents)[number] = {
      ...CALENDAR_EVENTS[0]!,
      id: `ev-${calendarEvents.length + 1}`,
      type: (typeof payload.type === 'string' ? payload.type : 'INTERVIEW') as (typeof calendarEvents)[number]['type'],
      title: String(payload.title ?? ''),
      startsAt: String(payload.startsAt ?? now),
      endsAt: String(payload.endsAt ?? payload.startsAt ?? now),
      source: 'LOCAL',
      revision: 1,
      applicationId: null,
      notes: String(payload.notes ?? ''),
      createdAt: now,
      updatedAt: now,
    }
    calendarEvents.push(created)
    return json(201, { data: created })
  }
  const eventMatch = tail.match(/^\/calendar\/events\/([^/]+)$/)
  if (eventMatch && (method === 'PATCH' || method === 'DELETE')) {
    const at = calendarEvents.findIndex((event) => event.id === eventMatch[1])
    const current = calendarEvents[at]
    if (!current) return json(404, { error: { code: 'NOT_FOUND', message: 'resource not found' } })
    const payload = await readJson(input, init)
    if (payload.expectedRevision !== current.revision) return json(409, { error: { code: 'REVISION_CONFLICT', message: 'resource was modified' } })
    if (method === 'DELETE') {
      calendarEvents.splice(at, 1)
      return new Response(null, { status: 204 })
    }
    const next = {
      ...current,
      revision: current.revision + 1,
      title: typeof payload.title === 'string' ? payload.title : current.title,
      startsAt: typeof payload.startsAt === 'string' ? payload.startsAt : current.startsAt,
      endsAt: typeof payload.endsAt === 'string' ? payload.endsAt : current.endsAt,
      updatedAt: new Date().toISOString(),
    }
    calendarEvents[at] = next
    return json(200, { data: next })
  }
  if (method === 'GET' && tail === '/me/offers') {
    const box = url.searchParams.get('box')
    const blocked = new Set(blockList().map((item) => item.user.id))
    const archived = url.searchParams.get('archived') === '1'
    const received = receivedOffers.filter((item) => !blocked.has(item.sender.id))
    const data = employerPersona()
      ? []
      : (box === 'sent' ? sentOffers : received).filter((item) => archived === Boolean(item.archivedAt)).map(offerView)
    return json(200, slicePage(url, data, (item) => item.id))
  }
  if (method === 'GET' && tail === '/me/blocks') {
    const data = blockList()
    return json(200, { data, page: { nextCursor: null, hasMore: false, total: data.length } })
  }
  if (method === 'POST' && tail === '/me/content-reports') {
    await readJson(input, init)
    return json(201, { data: {} })
  }
  if (method === 'POST' && tail === '/me/blocks') {
    const payload = await readJson(input, init)
    const userId = String(payload.userId ?? '')
    const known = [...receivedOffers.map((item) => item.sender), ...sentOffers.map((item) => item.recipient)].find((item) => item.id === userId)
    const profile = hubProfiles.find((item) => item.userId === userId)
    const user = known ?? { id: userId, displayName: profile?.displayName ?? userId, avatarUrl: null, companyName: null, headline: profile?.headline ?? '' }
    if (!blockList().some((item) => item.user.id === userId)) setBlocks([{ user, createdAt: new Date().toISOString() }, ...blockList()])
    return new Response(null, { status: 204 })
  }
  const blockMatch = tail.match(/^\/me\/blocks\/([^/]+)$/)
  if (blockMatch && method === 'DELETE') {
    setBlocks(blockList().filter((item) => item.user.id !== decodeURIComponent(blockMatch[1] ?? '')))
    return new Response(null, { status: 204 })
  }
  const offerAction = tail.match(/^\/me\/offers\/([^/]+)\/(archive|unarchive|report)$/)
  if (offerAction && method === 'POST') {
    const found = offerById(offerAction[1] ?? '')
    if (!found) return json(404, { error: { code: 'NOT_FOUND', message: '제안을 찾지 못했어요' } })
    if (offerAction[2] === 'report') return new Response(null, { status: 204 })
    found.archivedAt = offerAction[2] === 'archive' ? new Date().toISOString() : null
    return json(200, { data: offerView(found) })
  }
  const offerMessages = tail.match(/^\/me\/offers\/([^/]+)\/messages$/)
  if (offerMessages) {
    const id = offerMessages[1] ?? ''
    if (!offerById(id)) return json(404, { error: { code: 'NOT_FOUND', message: '제안을 찾지 못했어요' } })
    if (method === 'GET') {
      const data = [...(offerThreads.get(id) ?? []), ...(cantSend(id) ? [failedReply(id)] : [])]
      return json(200, slicePage(url, data.map(({ sender: { avatarUrl: _avatarUrl, ...sender }, ...message }) => ({ ...message, sender })), (item) => item.id, false))
    }
    if (method === 'POST') {
      const payload = await readJson(input, init)
      const created: OfferMessage = {
        id: `msg-${Date.now()}`,
        offerId: id,
        sender: { id: 'u1', displayName: meProfile.displayName, avatarUrl: null },
        body: String(payload.body ?? ''),
        createdAt: new Date().toISOString(),
      }
      const list = offerThreads.get(id) ?? []
      list.push(created)
      offerThreads.set(id, list)
      return json(200, { data: created })
    }
  }
  const offerAccept = tail.match(/^\/me\/offers\/([^/]+)\/accept$/)
  if (offerAccept && method === 'POST') {
    const found = offerById(offerAccept[1] ?? '')
    if (!found) return json(404, { error: { code: 'NOT_FOUND', message: '제안을 찾지 못했어요' } })
    const payload = await readJson(input, init)
    found.status = 'ACCEPTED'
    respondedAt.set(found.id, new Date().toISOString())
    if (typeof payload.reply === 'string' && payload.reply.trim()) {
      const list = offerThreads.get(found.id) ?? []
      list.push({
        id: `msg-${Date.now()}`,
        offerId: found.id,
        sender: { id: 'u1', displayName: meProfile.displayName, avatarUrl: null },
        body: payload.reply.trim(),
        createdAt: new Date().toISOString(),
      })
      offerThreads.set(found.id, list)
    }
    return json(200, { data: offerView(found) })
  }
  const offerDecline = tail.match(/^\/me\/offers\/([^/]+)\/decline$/)
  if (offerDecline && method === 'POST') {
    const found = offerById(offerDecline[1] ?? '')
    if (!found) return json(404, { error: { code: 'NOT_FOUND', message: '제안을 찾지 못했어요' } })
    found.status = 'DECLINED'
    respondedAt.set(found.id, new Date().toISOString())
    return json(200, { data: offerView(found) })
  }
  const offerDetail = tail.match(/^\/me\/offers\/([^/]+)$/)
  if (offerDetail && method === 'GET') {
    const found = offerById(offerDetail[1] ?? '')
    if (!found) return json(404, { error: { code: 'NOT_FOUND', message: '제안을 찾지 못했어요' } })
    return json(200, { data: offerView(found) })
  }
  if (method === 'POST' && tail === '/me/notifications/read') {
    const payload = await readJson(input, init)
    const now = new Date().toISOString()
    const ids = Array.isArray(payload.ids) ? new Set(payload.ids.map(String)) : null
    setNoticeBox(noticeBox().map((item) => (payload.all === true || ids?.has(item.id) ? { ...item, readAt: item.readAt ?? now } : item)))
    return new Response(null, { status: 204 })
  }
  if (method === 'GET' && tail === '/me/notifications/unread') return json(200, { data: { count: noticeBox().filter((item) => !item.readAt).length } })
  if (method === 'GET' && tail === '/me/notifications') {
    return json(200, slicePage(url, noticeBox().map((item) => ({ source: 'push', ...item })), (item) => item.id, false))
  }
  if (method === 'GET' && tail === '/me/notice') return json(200, { data: null })
  if (tail === '/me/settings' && method === 'GET') return json(200, { data: settings })
  if (tail === '/me/settings' && method === 'PATCH') {
    const payload = await readJson(input, init)
    setSettings({ ...settings, ...(payload as Partial<Settings>) })
    return json(200, { data: settings })
  }
  if (tail === '/me/consents' && method === 'GET') return json(200, { data: consentNow() })
  if (tail === '/me/consents' && method === 'PUT') {
    const payload = await readJson(input, init)
    const at = new Date().toISOString()
    setConsent({
      ...consent,
      ...('referenceData' in payload ? { referenceData: Boolean(payload.referenceData), updatedAt: at } : {}),
      ...(payload.aiTransfer === true
        ? {
            aiTransfer: {
              version: typeof payload.aiTransferVersion === 'string' ? payload.aiTransferVersion : null,
              at,
              aiTransferValid: true,
            },
          }
        : {}),
      ...(payload.aiTransfer === false
        ? { aiTransfer: { version: null, at: null, aiTransferValid: false } }
        : {}),
    })
    return json(200, { data: consentNow() })
  }
  if (tail === '/me/consents/terms' && method === 'PUT') {
    const payload = await readJson(input, init)
    const at = new Date().toISOString()
    setConsent({
      ...consent,
      terms: { version: LEGAL_VERSION, age14At: at, serviceTermsAt: at, privacyAt: at, marketing: Boolean(payload.marketing), marketingAt: payload.marketing ? at : null, termsValid: true },
    })
    return json(200, { data: consent })
  }
  return null
}
