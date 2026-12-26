import type { Session } from '@push/api-client'
import { sessionStore } from '@web/core/session/session'
import { isWebView } from '@web/core/utils/bridge'

type Fit = {
  document: string
  score: number
  parts: { label: string; value: number }[]
  weakness: string
}

export const mockFit: Fit = {
  document: '김서준_백엔드_이력서_2026',
  score: 6.9,
  parts: [
    { label: '기술 스택', value: 7.5 },
    { label: '경험 연관성', value: 7 },
    { label: '경력 수준', value: 8 },
    { label: '키워드', value: 4.5 },
    { label: '도메인', value: 5 },
  ],
  weakness: 'Kafka 운영 경험과 부하 테스트 근거가 부족해요',
}

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export const MEMBER_EMAIL = 'mina.lee@moapay.kr'

export type MockPersona = 'personal' | 'employer' | 'employer-pro' | 'employer-ultra' | 'employer-new'

const PERSONAS: MockPersona[] = ['personal', 'employer', 'employer-pro', 'employer-ultra', 'employer-new']

export let persona: MockPersona | null = null
export const TAKEN_EMAILS = ['taken@push.app', 'seojun.kim@gmail.com']

export const mockPersona = () => persona

export const setMockPersona = (value: string | null | undefined) => {
  persona = PERSONAS.find((item) => item === value) ?? null
}

export const MOCK_SWITCHES = [
  'ai-transfer-on',
  'applicant-move-fail',
  'apply-fail',
  'apply-no-docs',
  'apply-slow',
  'auth-exchange-wait',
  'billing-ledger',
  'blocks-empty',
  'blocks-list',
  'bookmarks-empty',
  'calendar-google-off',
  'chat-approve',
  'chat-draft',
  'chat-limit',
  'chat-member',
  'chat-multiple',
  'chat-queue',
  'chat-sections',
  'chat-tool',
  'chat-turns',
  'chat-writing',
  'docs-delete-fail',
  'docs-deleted',
  'docs-removed',
  'docs-empty',
  'docs-uploading',
  'docs-unreadable',
  'follows-empty',
  'home-latest-error',
  'inbox-archive',
  'inbox-block',
  'inbox-cant-send',
  'inbox-empty',
  'inbox-report',
  'invite-accept-wait',
  'invite-expired',
  'invite-invalid',
  'invite-join-limit',
  'invite-other-account',
  'links-empty',
  'load-fail',
  'login-code-expired',
  'login-code-limit',
  'login-code-wrong',
  'login-phone-taken',
  'login-social-fail',
  'notif-empty',
  'offer-blocked',
  'legal-14',
  'payments-disabled',
  'phone-sent',
  'posts-empty',
  'profile-save-fail',
  'pw-reset-expired',
  'role-member',
  'signup-consent',
  'signup-taken-employer',
  'slow',
  'social-error',
  'terms-again',
  'verify-expired',
] as const

export type MockSwitch = (typeof MOCK_SWITCHES)[number]

export let switches = new Set<MockSwitch>()

export const setMockSwitches = (value: string | null | undefined) => {
  const names = (value ?? '').split(',').map((part) => part.trim())
  switches = new Set(MOCK_SWITCHES.filter((name) => names.includes(name)))
}

export const mockSwitch = (name: MockSwitch) => switches.has(name) && !isWebView()

const HOLD_MS = 20_000

export const hold = () => new Promise((resolve) => setTimeout(resolve, HOLD_MS))

export const failure = (status: number, code: string, message: string, details?: Record<string, unknown>) =>
  json(status, { error: { code, message, ...(details ? { details } : {}) } })

export const internalError = () => failure(500, 'INTERNAL', '잠시 후 다시 시도해 주세요')

export const companyPersona = (kind: MockPersona | null) => kind === 'employer' || kind === 'employer-pro' || kind === 'employer-ultra'

export const memberView = () => companyPersona(persona) && (mockSwitch('role-member') || mockSwitch('chat-member'))

export const MEMBER_USER = { id: 'u-member', displayName: '한지호', email: 'jiho.han@moapay.kr' }

export const mockSession = (kind: MockPersona): Session => {
  if (companyPersona(kind) && memberView()) {
    return {
      accessToken: 'mock-access',
      refreshToken: 'mock-refresh',
      expiresIn: 900,
      user: {
        id: MEMBER_USER.id,
        displayName: MEMBER_USER.displayName,
        locale: 'ko',
        accountType: 'EMPLOYER',
        companyId: 'co-1',
        companyRole: 'MEMBER',
      },
    }
  }
  if (companyPersona(kind)) {
    return {
      accessToken: 'mock-access',
      refreshToken: 'mock-refresh',
      expiresIn: 900,
      user: {
        id: 'u1',
        displayName: '이민아',
        locale: 'ko',
        accountType: 'EMPLOYER',
        companyId: 'co-1',
        companyRole: 'ADMIN',
      },
    }
  }
  if (kind === 'employer-new') {
    return {
      accessToken: 'mock-access',
      refreshToken: 'mock-refresh',
      expiresIn: 900,
      user: {
        id: 'u1',
        displayName: MEMBER_EMAIL,
        locale: 'ko',
        accountType: 'EMPLOYER',
        companyId: null,
        companyRole: null,
      },
    }
  }
  return {
    accessToken: 'mock-access',
    refreshToken: 'mock-refresh',
    expiresIn: 900,
    user: {
      id: 'u1',
      displayName: '김서준',
      locale: 'ko',
      accountType: 'PERSONAL',
      companyId: null,
      companyRole: null,
    },
  }
}

export const loginPersona = (email: string): MockPersona => {
  if (email.startsWith('employer-new')) return 'employer-new'
  if (email.startsWith('employer')) return 'employer'
  return persona ?? 'personal'
}

export const readJson = async (input: RequestInfo | URL, init?: RequestInit) => {
  try {
    if (input instanceof Request) return (await input.clone().json()) as Record<string, unknown>
    if (typeof init?.body === 'string') return JSON.parse(init.body) as Record<string, unknown>
    return {}
  } catch {
    return {}
  }
}

export const readForm = async (input: RequestInfo | URL, init?: RequestInit) => {
  try {
    if (input instanceof Request) return await input.clone().formData()
    if (typeof FormData !== 'undefined' && init?.body instanceof FormData) return init.body
  } catch {
    return null
  }
  return null
}

export const matches = (pathname: string, suffix: string) => pathname === suffix || pathname.endsWith(suffix)

export const DAY_MS = 86_400_000
export const HOME_RAIL_SIZE = 5

export const routeTail = (pathname: string) => {
  const marker = '/api/v1'
  const at = pathname.indexOf(marker)
  const tail = (at >= 0 ? pathname.slice(at + marker.length) : pathname).replace(/\/+$/, '')
  return tail || '/'
}

export const slicePage = <T,>(url: URL, items: T[], idOf: (item: T) => string, counted = true) => {
  const rawLimit = Number(url.searchParams.get('limit') ?? String(items.length || 1))
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : items.length || 1
  const cursor = url.searchParams.get('cursor')
  const found = cursor ? items.findIndex((item) => idOf(item) === cursor) : -1
  const start = found >= 0 ? found + 1 : 0
  const data = items.slice(start, start + limit)
  const hasMore = start + limit < items.length
  const last = data[data.length - 1]
  return { data, page: { nextCursor: hasMore && last ? idOf(last) : null, hasMore, ...(counted ? { total: items.length } : {}) } }
}

export const personaKey = () => mockPersona() ?? 'default'

export const APP_VIEWER_ID = 'dev'

export const currentUserId = () => sessionStore.load()?.user.id ?? 'u1'
