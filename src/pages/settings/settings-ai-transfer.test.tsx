// @vitest-environment happy-dom
import type { Consent, Settings } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AI_NOTICE_CONFIRM, AI_NOTICE_ROWS, AI_NOTICE_TITLE, AI_NOTICE_VERSION } from '../../features/chat'
import SettingsPage from './settings-page'
import {
  AI_TRANSFER_APP_ON_HINT,
  AI_TRANSFER_DESCRIPTION,
  AI_TRANSFER_DESCRIPTION_PERSONAL,
  AI_TRANSFER_FAILED,
  AI_TRANSFER_LABEL,
  AI_TRANSFER_OFF_BODY_EMPLOYER,
  AI_TRANSFER_OFF_BODY_PERSONAL_APP,
  AI_TRANSFER_OFF_BODY_PERSONAL_BASE,
  AI_TRANSFER_OFF_CONFIRM,
  AI_TRANSFER_OFF_TITLE,
  AI_TRANSFER_STATE_OFF,
  SETTINGS_LOAD_ERROR,
} from './constants'

const api = vi.hoisted(() => ({
  meConsents: vi.fn(),
  mePatchConsents: vi.fn(),
}))

const session = vi.hoisted(() => ({ accountType: 'PERSONAL' as 'PERSONAL' | 'EMPLOYER' }))

vi.mock('../../shared/api/operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../shared/api/operations')>()),
  meConsents: api.meConsents,
  mePatchConsents: api.mePatchConsents,
}))

vi.mock('../../shared/auth/use-session', () => ({
  useSession: () => ({ user: { accountType: session.accountType, displayName: '김서준' } }),
}))

vi.mock('../../features/profile', () => ({ MySide: () => <aside /> }))

vi.mock('../../shared/utils/theme', () => ({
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

const consent = (extra: Partial<Consent> = {}): Consent => ({
  referenceData: false,
  updatedAt: null,
  aiTransfer: { version: null, at: null, aiTransferValid: false },
  referenceConsent: { available: false, version: null, at: null, askAgain: false },
  ...extra,
})

const onConsent = () =>
  consent({ aiTransfer: { version: '1.0', at: '2026-12-23T00:00:00.000Z', aiTransferValid: false } })

const flush = async () => {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

const button = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('button')].find((item) => item.textContent === label)

const aiSwitch = (container: HTMLElement) =>
  [...container.querySelectorAll('label.switch-row')]
    .find((row) => row.textContent?.includes(AI_TRANSFER_LABEL))
    ?.querySelector('input')

const aiRow = (container: HTMLElement) =>
  [...container.querySelectorAll('.set-row')].find((row) => row.textContent?.includes(AI_TRANSFER_LABEL))

describe('settings AI transfer consent', () => {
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
    api.meConsents.mockResolvedValue(onConsent())
    api.mePatchConsents.mockImplementation(async (patch: { aiTransfer: boolean }) =>
      patch.aiTransfer
        ? consent({ aiTransfer: { version: 'web-employer-1.0', at: 'now', aiTransferValid: true } })
        : consent({ aiTransfer: { version: null, at: null, aiTransferValid: false } }),
    )
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  it('shows a personal account with aiTransfer.at set as on, even when aiTransferValid is false', async () => {
    await render()

    expect(aiSwitch(container)?.checked).toBe(true)
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_DESCRIPTION_PERSONAL)
    act(() => root.unmount())
    container.remove()
    session.accountType = 'EMPLOYER'
    await render()
    expect(aiSwitch(container)?.checked).toBe(true)
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_DESCRIPTION)
  })

  it('turns a personal account off with the dialog and sends aiTransfer false', async () => {
    await render()
    await act(async () => aiSwitch(container)?.click())

    expect(container.textContent).toContain(AI_TRANSFER_OFF_TITLE)
    expect(container.textContent).toContain(AI_TRANSFER_OFF_BODY_PERSONAL_BASE)
    expect(container.textContent).not.toContain(AI_TRANSFER_APP_ON_HINT)
    expect(button(container, '취소')).toBeDefined()
    expect(button(container, AI_TRANSFER_OFF_CONFIRM)).toBeDefined()

    await act(async () => button(container, '취소')?.click())
    expect(api.mePatchConsents).not.toHaveBeenCalled()
    expect(aiSwitch(container)?.checked).toBe(true)

    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await flush()

    expect(api.mePatchConsents).toHaveBeenCalledWith({ aiTransfer: false })
    expect(aiSwitch(container)).toBeUndefined()
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_STATE_OFF)
  })

  it('says job-fit scoring stops in the personal off dialog', async () => {
    await render()
    await act(async () => aiSwitch(container)?.click())

    expect(container.textContent).toContain('공고 적합도 평가가 멈춰요')
  })

  it('shows a personal account that is off only the state, with no place to turn it on', async () => {
    api.meConsents.mockResolvedValue(consent())
    await render()

    expect(aiSwitch(container)).toBeUndefined()
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_STATE_OFF)
    expect(aiRow(container)?.textContent).not.toContain(AI_TRANSFER_APP_ON_HINT)
    expect(api.mePatchConsents).not.toHaveBeenCalled()
  })

  it('names the app place when VITE_BOT_AI_SWITCH_LIVE is 1', async () => {
    vi.stubEnv('VITE_BOT_AI_SWITCH_LIVE', '1')
    api.meConsents.mockResolvedValue(consent())
    await render()

    expect(aiSwitch(container)).toBeUndefined()
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_APP_ON_HINT)
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_STATE_OFF)
  })

  it('uses the app sentence in the personal off dialog only when the setting is on', async () => {
    vi.stubEnv('VITE_BOT_AI_SWITCH_LIVE', '1')
    await render()
    await act(async () => aiSwitch(container)?.click())

    expect(container.textContent).toContain(AI_TRANSFER_OFF_BODY_PERSONAL_APP)
  })

  it('uses the employer body for an employer account', async () => {
    session.accountType = 'EMPLOYER'
    await render()
    await act(async () => aiSwitch(container)?.click())

    expect(container.textContent).toContain(AI_TRANSFER_OFF_BODY_EMPLOYER)
    expect(container.textContent).not.toContain(AI_TRANSFER_OFF_BODY_PERSONAL_BASE)
  })

  it('never sends aiTransfer true for a personal account', async () => {
    api.meConsents.mockResolvedValue(consent())
    await render()

    expect(aiSwitch(container)).toBeUndefined()
    expect(api.mePatchConsents).not.toHaveBeenCalled()
  })

  it('keeps an employer that stored web-employer-1.0 on without showing the notice again', async () => {
    session.accountType = 'EMPLOYER'
    api.meConsents.mockResolvedValue(
      consent({ aiTransfer: { version: 'web-employer-1.0', at: '2026-12-23T00:00:00.000Z', aiTransferValid: true } }),
    )
    await render()

    expect(aiSwitch(container)?.checked).toBe(true)
    expect(container.textContent).not.toContain(AI_NOTICE_TITLE)
  })

  it('shows the employer notice before turning on and saves the employer version', async () => {
    session.accountType = 'EMPLOYER'
    api.meConsents.mockResolvedValue(consent())
    await render()
    await act(async () => aiSwitch(container)?.click())
    await vi.waitFor(() => expect(container.textContent).toContain(AI_NOTICE_TITLE))

    for (const row of AI_NOTICE_ROWS) expect(container.textContent).toContain(row.text)
    await act(async () => button(container, AI_NOTICE_CONFIRM)?.click())
    await flush()

    expect(api.mePatchConsents).toHaveBeenCalledWith({
      aiTransfer: true,
      aiTransferVersion: AI_NOTICE_VERSION,
    })
    expect(aiSwitch(container)?.checked).toBe(true)
  })

  it('keeps the switch on and shows the usual error when turning off fails', async () => {
    api.mePatchConsents.mockRejectedValue(new Error('offline'))
    await render()
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await flush()

    expect(container.textContent).toContain(AI_TRANSFER_FAILED)
    expect(aiSwitch(container)?.checked).toBe(true)
  })

  it('shows loading and error states instead of an on or off switch', async () => {
    api.meConsents.mockReturnValue(new Promise(() => undefined))
    await render()
    expect(aiSwitch(container)).toBeUndefined()
    expect(container.querySelector('.skeleton-block')).not.toBeNull()

    act(() => root.unmount())
    container.remove()
    api.meConsents.mockRejectedValue(new Error('offline'))
    await render()
    expect(aiSwitch(container)).toBeUndefined()
    expect(container.textContent).toContain(SETTINGS_LOAD_ERROR)
  })
})
