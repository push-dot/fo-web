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
  AI_TRANSFER_OFF_PENDING,
  AI_TRANSFER_OFF_TITLE,
  AI_TRANSFER_OFF_WAITING,
  AI_TRANSFER_STATE_OFF,
  SETTINGS_LOAD_ERROR,
} from './constants'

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

const deferred = <T,>() => {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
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
    vi.useRealTimers()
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

  it('sends one off request when the confirm button is clicked twice in one tick', async () => {
    api.mePatchConsents.mockReturnValue(new Promise(() => undefined))
    await render()
    await act(async () => aiSwitch(container)?.click())
    const confirm = button(container, AI_TRANSFER_OFF_CONFIRM)

    await act(async () => {
      confirm?.click()
      confirm?.click()
    })

    expect(api.mePatchConsents).toHaveBeenCalledTimes(1)
    expect(api.mePatchConsents).toHaveBeenCalledWith({ aiTransfer: false })
  })

  it('shows the small spinner, busy text and aria-busy on the off button while pending', async () => {
    api.mePatchConsents.mockReturnValue(new Promise(() => undefined))
    await render()
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await flush()

    const confirm = button(container, AI_TRANSFER_OFF_PENDING)
    expect(confirm).toBeDefined()
    expect(confirm?.querySelector('.auth-spin')).not.toBeNull()
    expect(confirm?.getAttribute('aria-busy')).toBe('true')
    expect(container.querySelector('[role="status"]')?.textContent).toBe('')
    expect(button(container, '취소')?.disabled).toBe(true)
  })

  it('ignores Escape, outside clicks and cancel while the off request is pending', async () => {
    api.mePatchConsents.mockReturnValue(new Promise(() => undefined))
    await render()
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await flush()
    const dialog = container.querySelector('[role="dialog"]')
    expect(dialog).not.toBeNull()

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()

    await act(async () => {
      container.querySelector('.sheet-scrim')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()

    await act(async () => button(container, '취소')?.click())
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
    expect(dialog?.contains(document.activeElement)).toBe(true)
  })

  it('shows the wait notice only after two seconds of waiting', async () => {
    api.mePatchConsents.mockReturnValue(new Promise(() => undefined))
    await render()
    vi.useFakeTimers()
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_900)
    })
    expect(container.querySelector('[role="status"]')?.textContent).toBe('')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(container.querySelector('[role="status"]')?.textContent).toBe(AI_TRANSFER_OFF_WAITING)
  })

  it('never shows the wait notice when the off answer arrives within two seconds', async () => {
    const answer = deferred<Consent>()
    api.mePatchConsents.mockReturnValue(answer.promise)
    await render()
    vi.useFakeTimers()
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    await act(async () => {
      answer.resolve(consent())
      await vi.advanceTimersByTimeAsync(0)
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })

    expect(container.textContent).not.toContain(AI_TRANSFER_OFF_WAITING)
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(aiRow(container)?.textContent).toContain(AI_TRANSFER_STATE_OFF)
  })

  it('starts the wait notice delay over after a failure', async () => {
    const first = deferred<Consent>()
    api.mePatchConsents.mockReturnValueOnce(first.promise)
    await render()
    vi.useFakeTimers()
    const openAndConfirm = async () => {
      await act(async () => aiSwitch(container)?.click())
      await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
    }
    await openAndConfirm()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(container.querySelector('[role="status"]')?.textContent).toBe(AI_TRANSFER_OFF_WAITING)

    await act(async () => {
      first.reject(new Error('offline'))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(container.textContent).toContain(AI_TRANSFER_FAILED)
    expect(container.querySelector('[role="dialog"]')).toBeNull()

    api.mePatchConsents.mockReturnValueOnce(new Promise(() => undefined))
    await openAndConfirm()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_900)
    })
    expect(container.querySelector('[role="status"]')?.textContent).toBe('')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(container.querySelector('[role="status"]')?.textContent).toBe(AI_TRANSFER_OFF_WAITING)
  })

  it('shows no error before fifteen seconds while the off request is still running', async () => {
    api.mePatchConsents.mockReturnValue(new Promise(() => undefined))
    await render()
    vi.useFakeTimers()
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })

    expect(container.textContent).not.toContain(AI_TRANSFER_FAILED)
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it('refetches consents when turning off fails', async () => {
    api.mePatchConsents.mockRejectedValue(new Error('offline'))
    await render()
    expect(api.meConsents).toHaveBeenCalledTimes(1)
    await act(async () => aiSwitch(container)?.click())
    await act(async () => button(container, AI_TRANSFER_OFF_CONFIRM)?.click())
    await flush()

    expect(container.textContent).toContain(AI_TRANSFER_FAILED)
    expect(api.meConsents).toHaveBeenCalledTimes(2)
  })

  it('says job-fit scoring stops in the personal off dialog', async () => {
    await render()
    await act(async () => aiSwitch(container)?.click())

    const dialog = container.querySelector('[role="dialog"]')
    expect(dialog?.textContent).toContain('공고 적합도 평가가 멈춰요')
    expect(dialog?.textContent).toContain('채팅과 Code, 메모리 정리')
    expect(dialog?.textContent).not.toContain('스캔 문서')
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
