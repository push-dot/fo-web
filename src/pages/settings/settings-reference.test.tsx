// @vitest-environment happy-dom
import type { Consent, Settings } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import SettingsPage from './settings-page'
import { REFERENCE_AGREE, REFERENCE_DECLINE, REFERENCE_OFF, REFERENCE_ON, REFERENCE_TITLE, REFERENCE_VERSION, SETTINGS_GROUPS, SETTINGS_LABELS } from './constants'

const api = vi.hoisted(() => ({
  meConsents: vi.fn(),
  mePatchConsents: vi.fn(),
}))

const session = vi.hoisted(() => ({ accountType: 'PERSONAL' as 'PERSONAL' | 'EMPLOYER' }))

vi.mock('../../../packages/core/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/core/api/operations')>()),
  meConsents: api.meConsents,
  mePatchConsents: api.mePatchConsents,
}))

vi.mock('../../../packages/core/session/use-session', () => ({
  useSession: () => ({ user: { accountType: session.accountType, displayName: '김서준' } }),
}))

vi.mock('../../features/profile', () => ({ MySide: () => <aside /> }))

vi.mock('../../../packages/core/utils/theme', () => ({
  THEME_CHOICES: ['light', 'dark', 'system'],
  setTheme: vi.fn(),
  useTheme: () => 'light',
}))

const settings: Settings = {
  notifyDeadline: true,
  notifyOffer: true,
  notifyComment: true,
  notifyAiDone: true,
  notifyApplicationStage: true,
  locale: 'ko',
  profilePublic: true,
  careerStatusVisibility: 'everyone',
  hideFromCurrentCompany: false,
  contactVisibility: 'everyone',
  defaultTone: 'friendly',
  chatRetentionDays: null,
  allowAiReadMyFiles: true,
  aiAccessMode: 'AUTO',
  defaultEffort: 'MEDIUM',
  confirmBeforeEdit: true,
}

vi.mock('../../features/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/auth')>()),
  useAuthMe: () => ({ data: { provider: 'google' } }),
  useBlocks: () => ({ data: undefined }),
  useSettings: () => ({ data: settings, isLoading: false, isError: false }),
  useSignOut: () => vi.fn(),
}))

const AVAILABLE = { available: true, version: null, at: null, askAgain: false }

const flush = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

const button = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('button')].find((item) => item.textContent === label)

const referenceSwitch = (container: HTMLElement) =>
  [...container.querySelectorAll('label.switch-row')]
    .find((row) => row.textContent?.includes(SETTINGS_LABELS.reference))
    ?.querySelector('input')

describe('settings reference data consent', () => {
  let container: HTMLDivElement
  let root: Root

  const render = async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <SettingsPage />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    await flush()
  }

  beforeEach(() => {
    session.accountType = 'PERSONAL'
    api.meConsents.mockResolvedValue({ referenceData: false, updatedAt: null, aiTransfer: { version: null, at: null }, referenceConsent: AVAILABLE })
    api.mePatchConsents.mockImplementation(async (patch: { referenceData: boolean }) => ({
      referenceData: patch.referenceData,
      updatedAt: '2026-12-23T00:00:00.000Z',
      aiTransfer: { version: null, at: null },
      referenceConsent: AVAILABLE,
    }))
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.clearAllMocks()
  })

  it('shows the agent group for both account types and the reference row only for personal', async () => {
    const agentHeading = () =>
      [...container.querySelectorAll('h2')].some((heading) => heading.textContent === SETTINGS_GROUPS.agent)
    await render()
    expect(agentHeading()).toBe(true)
    expect(container.textContent).toContain(SETTINGS_LABELS.reference)
    act(() => root.unmount())
    container.remove()
    session.accountType = 'EMPLOYER'
    await render()
    expect(agentHeading()).toBe(true)
    expect(container.textContent).not.toContain(SETTINGS_LABELS.reference)
  })

  it('asks before turning on, sends nothing on decline, and sends the version on agree', async () => {
    await render()
    const toggle = referenceSwitch(container)
    expect(toggle).toBeDefined()
    await act(async () => toggle?.click())
    expect(container.textContent).toContain(REFERENCE_TITLE)
    const actions = [...container.querySelectorAll('.sheet-actions .btn')]
    expect(actions).toHaveLength(2)
    for (const action of actions) expect(action.className).toBe('btn sec')
    expect(api.mePatchConsents).not.toHaveBeenCalled()
    await act(async () => button(container, REFERENCE_DECLINE)?.click())
    expect(api.mePatchConsents).not.toHaveBeenCalled()
    expect(container.textContent).not.toContain(REFERENCE_TITLE)
    await act(async () => referenceSwitch(container)?.click())
    await act(async () => button(container, REFERENCE_AGREE)?.click())
    await flush()
    expect(api.mePatchConsents).toHaveBeenCalledWith({ referenceData: true, referenceDataVersion: REFERENCE_VERSION })
    expect(container.textContent).toContain(REFERENCE_ON)
  })

  it.each([
    ['says nothing about it', undefined],
    ['cannot take it yet', { ...AVAILABLE, available: false }],
  ])('hides the switch when the server %s', async (_, referenceConsent) => {
    api.meConsents.mockResolvedValue({ referenceData: false, updatedAt: null, referenceConsent })
    await render()
    expect(referenceSwitch(container)).toBeUndefined()
  })

  it('turns the switch off immediately once it was on', async () => {
    api.meConsents.mockResolvedValue({ referenceData: true, updatedAt: null, aiTransfer: { version: null, at: null } })
    await render()
    const toggle = referenceSwitch(container)
    expect(toggle?.checked).toBe(true)
    await act(async () => toggle?.click())
    await flush()
    expect(api.mePatchConsents).toHaveBeenCalledWith({ referenceData: false })
    expect(container.textContent).toContain(REFERENCE_OFF)
  })
})