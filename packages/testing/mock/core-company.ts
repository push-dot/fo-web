import type { Company, CompanyMember } from '@push/api-client'
import { sessionStore } from '@web/core/session/session'
import { MEMBER_EMAIL, mockPersona, memberView, MEMBER_USER, personaKey, currentUserId } from './core-session'

export const employerPersona = () => {
  const kind = mockPersona()
  return kind === 'employer' || kind === 'employer-pro' || kind === 'employer-ultra' || kind === 'employer-new'
}

export type CompanyInvite = { id: string; email: string; expiresAt: string; invitedAt: string; sentAt: number }

export type CompanyProfile = {
  legalName: string | null
  representativeName: string | null
  industry: string | null
  website: string | null
  intro: string | null
  logoKey: string | null
  logoUrl: string | null
}

export type CompanyRecord = {
  company: Company & CompanyProfile
  members: CompanyMember[]
  invites: CompanyInvite[]
}

export const INVITE_MS = 7 * 86_400_000

export const pendingInvite = (email: string): CompanyInvite => ({ id: `inv-${++inviteSeq}`, email, ...inviteWindow() })

export const inviteWindow = () => ({
  invitedAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + INVITE_MS).toISOString(),
  sentAt: Date.now(),
})

export const RESEND_COOLDOWN_SEC = 60

export const inviteView = ({ sentAt: _sentAt, ...item }: CompanyInvite) => item

export const MOAPAY_PROFILE: CompanyProfile = {
  legalName: '모아페이 주식회사',
  representativeName: '박정우',
  industry: '핀테크',
  website: 'moapay.kr',
  intro: '결제와 정산을 직접 만드는 핀테크 회사예요.',
  logoKey: null,
  logoUrl: null,
}

export const companyRecords = new Map<string, CompanyRecord>()

export let inviteSeq = 0

export const adminMember = (joinedAt: string): CompanyMember => ({
  userId: currentUserId(),
  email: MEMBER_EMAIL,
  displayName: sessionStore.load()?.user.displayName ?? '이민아',
  role: 'ADMIN',
  joinedAt,
})

export const COMPANY_BRAND = '모아페이'
export const COMPANY_BNO = '2148703921'

export const memberSeats = (plan: Company['plan'], verifiedAt: string): CompanyRecord => ({
  company: { id: 'co-1', bNo: COMPANY_BNO, name: COMPANY_BRAND, ...MOAPAY_PROFILE, plan, verifiedAt, role: 'MEMBER', seats: { used: 2, limit: 2 } },
  members: [
    { userId: 'u-admin', email: MEMBER_EMAIL, displayName: '이민아', role: 'ADMIN', joinedAt: verifiedAt },
    { userId: MEMBER_USER.id, email: MEMBER_USER.email, displayName: MEMBER_USER.displayName, role: 'MEMBER', joinedAt: '2026-09-02T00:00:00.000Z' },
    { userId: 'u-sora', email: 'sora.park@moapay.kr', displayName: '박소라', role: 'MEMBER', joinedAt: '2026-11-01T00:00:00.000Z' },
  ],
  invites: [
    {
      id: 'inv-pending',
      email: 'nuri.choi@moapay.kr',
      invitedAt: '2026-11-03T00:00:00.000Z',
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      sentAt: Date.now(),
    },
  ],
})

export const seedCompany = (): CompanyRecord | null => {
  const kind = mockPersona()
  const verifiedAt = '2026-09-01T00:00:00.000Z'
  if (memberView()) {
    const plan = kind === 'employer-ultra' ? 'ULTRA' : kind === 'employer' ? 'BASIC' : 'PRO'
    return memberSeats(plan, verifiedAt)
  }
  if (kind === 'employer') {
    return {
      company: {
        id: 'co-1',
        bNo: COMPANY_BNO,
        name: COMPANY_BRAND,
        ...MOAPAY_PROFILE,
        plan: 'BASIC',
        verifiedAt,
        role: 'ADMIN',
        seats: { used: 0, limit: 0 },
      },
      members: [adminMember(verifiedAt)],
      invites: [],
    }
  }
  if (kind === 'employer-pro') {
    return {
      company: {
        id: 'co-1',
        bNo: COMPANY_BNO,
        name: COMPANY_BRAND,
        ...MOAPAY_PROFILE,
        plan: 'PRO',
        verifiedAt,
        role: 'ADMIN',
        seats: { used: 1, limit: 2 },
      },
      members: [
        adminMember(verifiedAt),
        { userId: 'u-member', email: 'jiho.han@moapay.kr', displayName: '한지호', role: 'MEMBER', joinedAt: '2026-09-02T00:00:00.000Z' },
      ],
      invites: [],
    }
  }
  if (kind === 'employer-ultra') {
    return {
      company: {
        id: 'co-1',
        bNo: COMPANY_BNO,
        name: COMPANY_BRAND,
        ...MOAPAY_PROFILE,
        plan: 'ULTRA',
        verifiedAt,
        role: 'ADMIN',
        seats: { used: 0, limit: 5 },
      },
      members: [adminMember(verifiedAt)],
      invites: [],
    }
  }
  return null
}

export const companyRecord = (): CompanyRecord | null => {
  const key = personaKey()
  const existing = companyRecords.get(key)
  if (existing) return existing
  const seeded = seedCompany()
  if (!seeded) return null
  companyRecords.set(key, seeded)
  return seeded
}

export const companyMe = (): Company | null => companyRecord()?.company ?? null

export const rememberCompany = (record: CompanyRecord) => {
  companyRecords.set(personaKey(), record)
}
