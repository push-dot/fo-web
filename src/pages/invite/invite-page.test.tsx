// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INVITE_COPY } from './constants'
import InvitePage from './invite-page'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  openAppStore: vi.fn(),
  copyText: vi.fn(),
}))

vi.mock('./navigate', () => ({ openAppStore: mocks.openAppStore }))
vi.mock('../../../packages/core/utils/copy-text', () => ({ copyText: mocks.copyText }))

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const IPAD_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'

type Device = { userAgent: string; maxTouchPoints?: number; language?: string }

const setNavigator = ({ userAgent, maxTouchPoints = 0, language = 'ko-KR' }: Device) => {
  Object.defineProperty(window.navigator, 'userAgent', { value: userAgent, configurable: true })
  Object.defineProperty(window.navigator, 'maxTouchPoints', { value: maxTouchPoints, configurable: true })
  Object.defineProperty(window.navigator, 'language', { value: language, configurable: true })
}

const render = async (path = '/invite/ABCD1234') => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root?.render(
      createElement(
        MemoryRouter,
        { initialEntries: [path] },
        createElement(
          Routes,
          null,
          createElement(Route, { path: '/invite/:code', element: createElement(InvitePage) }),
        ),
      ),
    )
  })
}

const text = () => document.body.textContent ?? ''
const link = (href: string) => document.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)

let root: Root | undefined
let container: HTMLDivElement | undefined

beforeEach(() => {
  window.sessionStorage.clear()
  mocks.openAppStore.mockReset()
  mocks.copyText.mockReset()
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = undefined
  container = undefined
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('invite page devices', () => {
  it('shows the store button, app link and install line on iPhone when the store is live', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    await render()

    expect(document.querySelector('h1')?.textContent).toBe(INVITE_COPY.ko.title)
    expect(text()).toContain(INVITE_COPY.ko.lead)
    expect(link('https://apps.apple.com/kr/app/id6843635252')?.textContent).toBe(INVITE_COPY.ko.storeButton)
    expect(link('pushbot://invite/ABCD1234')?.textContent).toBe(INVITE_COPY.ko.openApp)
    expect(text()).toContain(INVITE_COPY.ko.installLine)
    expect(document.querySelector('[role="img"]')).toBeNull()
    expect(document.documentElement.lang).toBe('ko')
  })

  it('shows only the app link and the release line on iPhone when the store is off', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', undefined)
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    await render()

    expect(link('https://apps.apple.com/kr/app/id6843635252')).toBeNull()
    expect(link('pushbot://invite/ABCD1234')?.textContent).toBe(INVITE_COPY.ko.openApp)
    expect(text()).toContain(INVITE_COPY.ko.pendingLine)
    expect(text()).not.toContain(INVITE_COPY.ko.installLine)
  })

  it('treats an iPadOS desktop user agent as iOS', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPAD_DESKTOP, maxTouchPoints: 5 })
    await render()

    expect(link('https://apps.apple.com/kr/app/id6843635252')).not.toBeNull()
  })

  it('shows the Android line and no buttons', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: ANDROID, maxTouchPoints: 5 })
    await render()

    expect(text()).toContain(INVITE_COPY.ko.android)
    expect(document.querySelectorAll('main a')).toHaveLength(0)
    expect(document.querySelector('.auth-logo')?.getAttribute('href')).toBe('/')
    expect(mocks.openAppStore).not.toHaveBeenCalled()
  })

  it('shows the QR code, its line and the setting line on a computer', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPAD_DESKTOP, maxTouchPoints: 0 })
    await render()

    await vi.waitFor(() => expect(document.querySelector('[role="img"]')).not.toBeNull())
    expect(document.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(INVITE_COPY.ko.qrAlt)
    expect(text()).toContain(INVITE_COPY.ko.qrLine)
    expect(text()).toContain(INVITE_COPY.ko.installLine)
    expect(document.querySelectorAll('main a')).toHaveLength(0)
    expect(document.querySelector('.auth-logo')?.getAttribute('href')).toBe('/')
    expect(mocks.openAppStore).not.toHaveBeenCalled()
  })

  it('shows English copy and html lang for a non-Korean browser', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5, language: 'en-US' })
    await render()

    expect(document.querySelector('h1')?.textContent).toBe(INVITE_COPY.en.title)
    expect(text()).toContain(INVITE_COPY.en.lead)
    expect(link('https://apps.apple.com/kr/app/id6843635252')?.textContent).toBe(INVITE_COPY.en.storeButton)
    expect(text()).toContain(INVITE_COPY.en.installLine)
    expect(document.documentElement.lang).toBe('en')
  })

  it('escapes a malformed code in the app link', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', undefined)
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    await render('/invite/%3Cscript%3E')

    expect(link('pushbot://invite/%3Cscript%3E')).not.toBeNull()
    expect(document.querySelector('a[href*="<script>"]')).toBeNull()
  })

  it('makes no API request', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    await render()

    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('invite page store jump', () => {
  it('jumps once per code and tab, not on a remount or a bfcache restore', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    await render()
    expect(mocks.openAppStore).toHaveBeenCalledTimes(1)

    act(() => root?.unmount())
    await render()
    expect(mocks.openAppStore).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    expect(mocks.openAppStore).toHaveBeenCalledTimes(1)

    act(() => root?.unmount())
    await render('/invite/OTHER123')
    expect(mocks.openAppStore).toHaveBeenCalledTimes(2)
  })

  it('does not jump when sessionStorage cannot be read or written', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    const own = Object.getOwnPropertyDescriptor(window, 'sessionStorage')
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: () => {
          throw new Error('denied')
        },
      },
    })
    await render()
    expect(mocks.openAppStore).not.toHaveBeenCalled()

    act(() => root?.unmount())
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: () => null,
        setItem: () => {
          throw new Error('denied')
        },
      },
    })
    await render()
    expect(mocks.openAppStore).not.toHaveBeenCalled()
    if (own) Object.defineProperty(window, 'sessionStorage', own)
    else Reflect.deleteProperty(window, 'sessionStorage')
  })

  it('copies the invite link and opens the store, showing the copied line only on success', async () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    setNavigator({ userAgent: IPHONE, maxTouchPoints: 5 })
    mocks.copyText.mockResolvedValue(true)
    await render()
    mocks.openAppStore.mockClear()

    const store = link('https://apps.apple.com/kr/app/id6843635252')
    await act(async () => {
      store?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
      await Promise.resolve()
    })

    expect(mocks.copyText).toHaveBeenCalledWith(expect.stringContaining('/invite/ABCD1234'))
    expect(mocks.openAppStore).toHaveBeenCalledTimes(1)
    expect(text()).toContain(INVITE_COPY.ko.copied)

    mocks.copyText.mockResolvedValue(false)
    await act(async () => {
      store?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
      await Promise.resolve()
    })
    expect(mocks.openAppStore).toHaveBeenCalledTimes(2)
  })
})
