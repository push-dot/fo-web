// @vitest-environment happy-dom
import type { LegalStatus } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shownVersion, useLegalStatus } from './legal'

const operations = vi.hoisted(() => ({ legalStatus: vi.fn() }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock('./operations', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./operations')>()),
  legalStatus: operations.legalStatus,
}))

const status = (version: string): LegalStatus => ({
  version,
  effectiveOn: '2027-01-20',
  documents: {
    termsOfService: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/terms/${version}` },
    privacyPolicy: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/privacy/${version}` },
    privacyConsent: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/privacy-consent/${version}` },
    marketingConsent: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/marketing-consent/${version}` },
    paidTerms: { version, effectiveOn: '2027-01-20', url: `https://push.devcyjoon.tech/paid-terms/${version}` },
  },
  previous: null,
})

const Probe = ({ onState }: { onState: (state: ReturnType<typeof useLegalStatus>) => void }) => {
  onState(useLegalStatus())
  return null
}

describe('shownVersion', () => {
  it('uses the published version when this build has that page', () => {
    expect(shownVersion(status('1.3'))).toBe('1.3')
  })

  it('shows 1.4 only when the server publishes it', () => {
    expect(shownVersion(status('1.4'))).toBe('1.4')
  })

  it('falls back to the built version when the server is missing or newer than this build', () => {
    expect(shownVersion(undefined)).toBe('1.3')
    expect(shownVersion(status('9.9'))).toBe('1.3')
  })
})

describe('useLegalStatus', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined
  let client: QueryClient | undefined
  let latest: ReturnType<typeof useLegalStatus> | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    latest = undefined
    client = new QueryClient()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    client?.clear()
    root = undefined
    container = undefined
    client = undefined
    operations.legalStatus.mockReset()
    vi.useRealTimers()
  })

  const render = async () => {
    await act(async () => {
      root?.render(
        <QueryClientProvider client={client!}>
          <Probe onState={(state) => (latest = state)} />
        </QueryClientProvider>,
      )
    })
  }

  it('fails when the server has not answered within 3 seconds', async () => {
    operations.legalStatus.mockImplementation(() => new Promise(() => {}))
    await render()
    expect(latest?.isPending).toBe(true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
      await vi.runAllTimersAsync()
    })
    expect(client?.getQueryState(['legal'])?.status).toBe('error')
    expect(latest?.isError).toBe(true)
  })

  it('keeps the answer when it arrives before the deadline', async () => {
    operations.legalStatus.mockResolvedValue(status('1.3'))
    await render()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(latest?.data?.version).toBe('1.3')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(latest?.isError).toBe(false)
    expect(latest?.data?.version).toBe('1.3')
  })
})