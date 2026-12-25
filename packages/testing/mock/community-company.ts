import { type CompanyRecord, RESEND_COOLDOWN_SEC, adminMember, adminOnly, companyMe, companyRecord, currentUserId, failure, inviteView, inviteWindow, json, mockPersona, pendingInvite, readJson, rememberCompany, routeTail } from './core'

export const handleCompany = async (method: string, _url: URL, pathname: string, input: RequestInfo | URL, init?: RequestInit) => {
  const tail = routeTail(pathname)
  if (method === 'POST' && tail === '/companies/verify') {
    const payload = await readJson(input, init)
    const bNo = String(payload.bNo ?? '').replace(/\D/g, '')
    if (bNo === '0000000000' || bNo.length !== 10) {
      return json(422, {
        error: {
          code: 'BUSINESS_NOT_VERIFIED',
          message: '사업자 정보를 확인하지 못했어요',
          details: { reason: 'MISMATCH' },
        },
      })
    }
    if (bNo === '1111111111') {
      return json(409, { error: { code: 'COMPANY_EXISTS', message: '이미 등록된 사업자번호예요' } })
    }
    const verifiedAt = new Date().toISOString()
    const legalName = String(payload.legalName ?? '').trim()
    const company: CompanyRecord['company'] = {
      id: 'co-1',
      bNo,
      name: String(payload.bNm ?? ''),
      legalName: legalName || null,
      representativeName: null,
      industry: null,
      website: null,
      intro: null,
      logoKey: null,
      logoUrl: null,
      plan: null,
      verifiedAt,
      role: 'ADMIN',
      seats: { used: 0, limit: 0 },
    }
    rememberCompany({ company, members: [adminMember(verifiedAt)], invites: [] })
    return json(201, { data: company })
  }
  if (method === 'GET' && tail === '/companies/me/members') {
    const record = companyRecord()
    if (!record) return json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
    return json(200, { data: record.members })
  }
  if (method === 'GET' && tail === '/companies/me/invites') {
    const record = companyRecord()
    if (!record) return json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
    return json(200, { data: record.invites.map(inviteView) })
  }
  if (method === 'POST' && tail === '/companies/me/invites') {
    const record = companyRecord()
    if (!record) return json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
    if (record.company.role !== 'ADMIN') return adminOnly()
    const payload = await readJson(input, init)
    const email = String(payload.email ?? '')
    const same = (other: string) => other.toLowerCase() === email.toLowerCase()
    if (record.members.some((member) => same(member.email))) {
      return json(409, { error: { code: 'CONFLICT', message: '이미 담당자예요' } })
    }
    const pending = record.invites.find((item) => same(item.email))
    if (pending) {
      Object.assign(pending, inviteWindow())
      return json(201, { data: { email } })
    }
    if (record.company.seats.used >= record.company.seats.limit) {
      return json(403, { error: { code: 'SEAT_LIMIT', message: '담당자 수를 넘었어요' } })
    }
    record.invites.push(pendingInvite(email))
    record.company.seats.used += 1
    return json(201, { data: { email } })
  }
  const invitePath = tail.match(/^\/companies\/me\/invites\/([^/]+)(\/resend)?$/)
  if (invitePath && ((method === 'POST' && invitePath[2]) || (method === 'DELETE' && !invitePath[2]))) {
    const record = companyRecord()
    if (!record) return json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
    if (record.company.role !== 'ADMIN') return adminOnly()
    const invite = record.invites.find((item) => item.id === decodeURIComponent(invitePath[1] ?? ''))
    if (!invite) return failure(404, 'NOT_FOUND', '초대를 찾지 못했어요')
    if (method === 'DELETE') {
      record.invites = record.invites.filter((item) => item !== invite)
      record.company.seats.used = Math.max(0, record.company.seats.used - 1)
      return new Response(null, { status: 204 })
    }
    const wait = RESEND_COOLDOWN_SEC - Math.floor((Date.now() - invite.sentAt) / 1000)
    if (wait > 0) return failure(429, 'RATE_LIMITED', '잠시 후 다시 보내 주세요', { retryAfterSec: wait })
    Object.assign(invite, inviteWindow())
    return json(200, { data: inviteView(invite) })
  }
  const memberPath = tail.match(/^\/companies\/me\/members\/([^/]+)$/)
  if (memberPath && (method === 'DELETE' || method === 'PATCH')) {
    const record = companyRecord()
    if (!record) return json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
    if (record.company.role !== 'ADMIN') return adminOnly()
    const userId = decodeURIComponent(memberPath[1] ?? '')
    if (method === 'DELETE') {
      const index = record.members.findIndex((member) => member.userId === userId)
      if (index < 0) return json(404, { error: { code: 'NOT_FOUND', message: '담당자를 찾지 못했어요' } })
      record.members.splice(index, 1)
      record.company.seats.used = Math.max(0, record.company.seats.used - 1)
      return new Response(null, { status: 204 })
    }
    const payload = await readJson(input, init)
    if (payload.role !== 'ADMIN') return json(400, { error: { code: 'INVALID', message: '역할을 확인해 주세요' } })
    const target = record.members.find((member) => member.userId === userId)
    if (!target) return json(404, { error: { code: 'NOT_FOUND', message: '담당자를 찾지 못했어요' } })
    for (const member of record.members) {
      if (member.userId === userId) member.role = 'ADMIN'
      else if (member.role === 'ADMIN') member.role = 'MEMBER'
    }
    const mine = record.members.find((member) => member.userId === currentUserId())
    if (mine) record.company.role = mine.role
    return new Response(null, { status: 204 })
  }
  if (method === 'GET' && tail === '/companies/me') {
    const company = companyMe()
    return company ? json(200, { data: company }) : json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
  }
  if (method === 'PATCH' && tail === '/companies/me') {
    const record = companyRecord()
    if (!record) return json(404, { error: { code: 'COMPANY_NOT_FOUND', message: '회사를 찾지 못했어요' } })
    if (record.company.role !== 'ADMIN') return adminOnly()
    const payload = await readJson(input, init)
    const keys = ['legalName', 'representativeName', 'industry', 'website', 'intro', 'logoKey'] as const
    for (const key of keys) {
      const value = payload[key]
      if (key in payload) record.company[key] = typeof value === 'string' && value.trim() ? value.trim() : null
    }
    if ('logoKey' in payload) record.company.logoUrl = record.company.logoKey ? `/api/v1/uploads/images/${record.company.logoKey}` : null
    return json(200, { data: record.company })
  }
  if (method === 'DELETE' && tail === '/me') {
    const kind = mockPersona()
    if (kind === 'employer' || kind === 'employer-pro' || kind === 'employer-ultra') {
      return json(409, { error: { code: 'ADMIN_TRANSFER_REQUIRED', message: '관리자를 넘겨 주세요' } })
    }
    return new Response(null, { status: 204 })
  }
  return null
}
